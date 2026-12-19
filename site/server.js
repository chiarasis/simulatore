// The Clouded Issue — server locale
// Serve i file del sito e inoltra i messaggi tra il pannello di controllo e la visualizzazione 3D.
// Avvio:  node server.js   (poi apri http://localhost:8080)
// Il pannello può girare anche su un altro dispositivo (es. iPad) nella stessa rete:
//   http://<indirizzo-del-computer>:8080/panel.html
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.obj': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml',
};

const clients = new Set();
let lastState = null;

const projectionLocks = {
  round: { active: new Set(), waiting: [] },
  audio: { active: new Set(), waiting: [], readyAt: 0 },
};

function grantProjectionLocks(lock) {
  while (lock.waiting.length) {
    const next = lock.waiting[0];
    if (lock.active.size && (!next.shared || [...lock.active].some((entry) => !entry.shared))) return;
    lock.waiting.shift();
    lock.active.add(next);
  }
}

function broadcast(msg) {
  const data = `data: ${JSON.stringify(msg)}\n\n`;
  for (const res of clients) res.write(data);
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');

  if (url.pathname === '/api/ping') { res.writeHead(200, { 'X-Projection-Locks': '2' }); return res.end('ok'); }

  if (url.pathname === '/api/projection-lock' && req.method === 'POST') {
    const { name, id, action, mode, order } = Object.fromEntries(url.searchParams);
    if (!Object.hasOwn(projectionLocks, name) || !id || id.length > 100 ||
        !['acquire', 'renew', 'release'].includes(action)) {
      res.writeHead(400);
      return res.end();
    }
    const lock = projectionLocks[name];
    const now = Date.now();
    for (const entry of lock.active) {
      if (entry.expires <= now) lock.active.delete(entry);
    }
    lock.waiting = lock.waiting.filter((entry) => entry.expires > now);
    let entry = [...lock.active, ...lock.waiting].find((item) => item.id === id);
    if (action === 'release') {
      lock.active.delete(entry);
      lock.waiting = lock.waiting.filter((item) => item !== entry);
    } else if (action === 'acquire' && !entry) {
      entry = { id, shared: name === 'round' && mode === 'shared',
        order: Math.max(0, Math.min(2, Number(order) || 0)) };
      if (name === 'audio' && !lock.active.size && !lock.waiting.length) lock.readyAt = now + 1000;
      lock.waiting.push(entry);
      if (name === 'audio') lock.waiting.sort((a, b) => a.order - b.order);
    }
    if (entry && action !== 'release') entry.expires = now + 20000;
    if (!lock.readyAt || lock.readyAt <= now) grantProjectionLocks(lock);
    res.writeHead(200, { 'Cache-Control': 'no-store' });
    return res.end(lock.active.has(entry) ? 'granted' : 'waiting');
  }

  if (url.pathname === '/api/state') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(lastState));
  }

  if (url.pathname === '/api/events') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': hi\n\n');
    if (lastState) res.write(`data: ${JSON.stringify(lastState)}\n\n`);
    clients.add(res);
    const ka = setInterval(() => res.write(': ka\n\n'), 20000);
    req.on('close', () => { clearInterval(ka); clients.delete(res); });
    return;
  }

  if (url.pathname === '/api/send' && req.method === 'POST') {
    let body = '';
    req.on('data', (c) => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on('end', () => {
      try {
        const msg = JSON.parse(body);
        if (msg.type === 'state') lastState = msg;
        broadcast(msg);
      } catch (e) { /* ignore */ }
      res.writeHead(204); res.end();
    });
    return;
  }

  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    // il browser ricontrolla sempre i file: dopo una modifica basta ricaricare la pagina
    const etag = `"${st.size}-${st.mtimeMs}"`;
    const headers = { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: etag };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, headers); return res.end(); }
    if (path.extname(file) === '.mp4') {
      headers['Accept-Ranges'] = 'bytes';
      const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
      if (range && (range[1] || range[2])) {
        const start = range[1] ? Number(range[1]) : Math.max(0, st.size - Number(range[2]));
        const end = range[1] && range[2] ? Math.min(st.size - 1, Number(range[2])) : st.size - 1;
        if (start > end || start >= st.size) {
          res.writeHead(416, { ...headers, 'Content-Range': `bytes */${st.size}` });
          return res.end();
        }
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`,
          'Content-Length': end - start + 1 });
        if (req.method === 'HEAD') return res.end();
        return fs.createReadStream(file, { start, end }).pipe(res);
      }
    }
    res.writeHead(200, { ...headers, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}).listen(PORT, () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
  console.log(`\n  The Clouded Issue\n  Visualizzazione:  http://localhost:${PORT}/`);
  console.log(`  Pannello:         http://localhost:${PORT}/panel.html`);
  ips.forEach((ip) => console.log(`  Da iPad (stessa rete): http://${ip}:${PORT}/panel.html`));
  console.log('');
});
