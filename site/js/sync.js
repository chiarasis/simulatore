// Comunicazione tra la visualizzazione 3D e il pannello di controllo.
// - BroadcastChannel: finestre dello stesso browser (pulsante "Apri pannello").
// - Server (server.js, Server-Sent Events): dispositivi diversi, es. pannello su iPad.
const ID = Math.random().toString(36).slice(2);

export function createSync(onMessage) {
  const seen = new Set();
  const handle = (msg) => {
    if (!msg || msg.from === ID) return;
    if (msg.id) { if (seen.has(msg.id)) return; seen.add(msg.id); if (seen.size > 500) seen.clear(); }
    onMessage(msg);
  };

  let bc = null;
  const basePath = new URL('.', import.meta.url).pathname;
  try { bc = new BroadcastChannel('clouded-issue:' + basePath); bc.onmessage = (e) => handle(e.data); } catch (e) { /* not supported */ }

  let server = false;
  if (!location.hostname.endsWith('.github.io')) {
    fetch('api/ping').then(async (r) => {
      if (!r.ok || await r.text() !== 'ok') return;
      const es = new EventSource('api/events');
      es.onmessage = (e) => { try { handle(JSON.parse(e.data)); } catch (err) { /* ignore */ } };
      server = true;
    }).catch(() => {});
  }

  // Invia in ordine e conserva solo lo stato più recente mentre un invio è in corso.
  const pending = [];
  let sending = false;
  async function sendPending() {
    sending = true;
    while (pending.length) {
      const message = pending.shift();
      await fetch('api/send', {
        method: 'POST', body: JSON.stringify(message), keepalive: true,
      }).catch(() => {});
    }
    sending = false;
  }

  let n = 0;
  return {
    send(msg) {
      const m = { ...msg, from: ID, id: ID + ':' + (n++) };
      if (bc) bc.postMessage(m);
      if (server) {
        if (m.type === 'state' && pending.at(-1)?.type === 'state') pending[pending.length - 1] = m;
        else pending.push(m);
        if (!sending) sendPending();
      }
    },
  };
}
