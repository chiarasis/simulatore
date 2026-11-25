// Disegno degli effetti, direttamente dal modello OBJ (nessuna immagine esterna).
//
// Ogni ambito ha 4 livelli grafici (atlas 2×2) e due texture di dati:
//   aux1 / aux2: per ogni pixel e per ogni livello, QUANDO compare / scompare / cambia colore.
// Il valore codifica la tacca (0–3) e l'ordine dentro la tacca (0 = vicino al data center):
//   enc(k, r) = (k + 0.9·r) / 4 · 255     255 = mai
// Lo shader (js/effects.js) confronta questo valore con lo slider animato: così ogni passaggio di
// stato è una piccola animazione che parte dal data center e si allarga.
//
// Le aree di calore e rumore sono gli oggetti calore_2/3/4 e rumore2/3/4 dell'OBJ.
import { topFaces, tracePolys, parts } from './mappa.js';

// ── Colori ──────────────────────────────────────────────────────────────────────
export const PALETTE = {
  calore: '#ff5a36',
  rumore: '#b23a9c',
  uccelli: '#3f6f4f',
  aria: '#ff9ad5',
  lavoro: '#1597b3',
  crepe: '#3d3d3d',
  traliccio: '#ffe23e',
  tralicciCentro: '#d8f20c',
  contorno: '#ffe82e',
  contornoB: '#d8f20c',
  flora: '#138a52',
};

// ── Utilità ─────────────────────────────────────────────────────────────────────
const TAU = Math.PI * 2;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const enc = (k, r = 0) => (k == null ? 255 : Math.round(((k + 0.9 * clamp01(r)) / 4) * 255));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Nel worker si usa OffscreenCanvas; nella pagina (ripiego) un normale <canvas>
function makeCanvas(N) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(N, N);
  const c = document.createElement('canvas');
  c.width = c.height = N;
  return c;
}
const pixels = (canvas) => new Uint8Array(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.buffer);

// Maschera binaria M×M delle facce date
function raster(polyLists, M) {
  const c = makeCanvas(M);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000';
  x.beginPath();
  polyLists.forEach((p) => tracePolys(x, p, M));
  x.fill();
  const d = x.getImageData(0, 0, M, M).data;
  const out = new Uint8Array(M * M);
  for (let i = 0; i < M * M; i++) out[i] = d[i * 4 + 3] > 100 ? 1 : 0;
  return out;
}

// Distanza (in celle) dalla cella "1" più vicina — trasformata chamfer a due passate
function distance(mask, M) {
  const d = new Float32Array(M * M);
  for (let i = 0; i < M * M; i++) d[i] = mask[i] ? 0 : 1e9;
  const A = 1, B = Math.SQRT2;
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const i = y * M + x;
    let v = d[i];
    if (x > 0) v = Math.min(v, d[i - 1] + A);
    if (y > 0) {
      v = Math.min(v, d[i - M] + A);
      if (x > 0) v = Math.min(v, d[i - M - 1] + B);
      if (x < M - 1) v = Math.min(v, d[i - M + 1] + B);
    }
    d[i] = v;
  }
  for (let y = M - 1; y >= 0; y--) for (let x = M - 1; x >= 0; x--) {
    const i = y * M + x;
    let v = d[i];
    if (x < M - 1) v = Math.min(v, d[i + 1] + A);
    if (y < M - 1) {
      v = Math.min(v, d[i + M] + A);
      if (x < M - 1) v = Math.min(v, d[i + M + 1] + B);
      if (x > 0) v = Math.min(v, d[i + M - 1] + B);
    }
    d[i] = v;
  }
  return d;
}

function sampler(grid, M, scale = 1) {
  return (u, v) => {
    const x = Math.max(0, Math.min(M - 1, Math.floor(u * M)));
    const y = Math.max(0, Math.min(M - 1, Math.floor(v * M)));
    return grid[y * M + x] * scale;
  };
}

// Componenti connesse (4-vicini) di una maschera: etichette e aree
function label(mask, M) {
  const lab = new Int32Array(M * M);
  const areas = [0];
  const stack = [];
  let n = 0;
  for (let i = 0; i < M * M; i++) {
    if (!mask[i] || lab[i]) continue;
    n++;
    let area = 0;
    lab[i] = n; stack.push(i);
    while (stack.length) {
      const j = stack.pop(); area++;
      const x = j % M, y = (j / M) | 0;
      if (x > 0 && mask[j - 1] && !lab[j - 1]) { lab[j - 1] = n; stack.push(j - 1); }
      if (x < M - 1 && mask[j + 1] && !lab[j + 1]) { lab[j + 1] = n; stack.push(j + 1); }
      if (y > 0 && mask[j - M] && !lab[j - M]) { lab[j - M] = n; stack.push(j - M); }
      if (y < M - 1 && mask[j + M] && !lab[j + M]) { lab[j + M] = n; stack.push(j + M); }
    }
    areas.push(area);
  }
  return { lab, areas };
}

// Contorni (marching squares) di una maschera binaria: anelli chiusi in coordinate 0–1
function contours(g, M) {
  const W = M + 2;
  const val = (x, y) => (x >= 1 && x <= M && y >= 1 && y <= M ? g[(y - 1) * M + (x - 1)] : 0);
  const Hid = (x, y) => (y * W + x) * 2, Vid = (x, y) => (y * W + x) * 2 + 1;
  const adj = new Map();
  const link = (a, b) => {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b); adj.get(b).push(a);
  };
  for (let y = 0; y <= M; y++) for (let x = 0; x <= M; x++) {
    const code = (val(x, y) << 3) | (val(x + 1, y) << 2) | (val(x + 1, y + 1) << 1) | val(x, y + 1);
    if (code === 0 || code === 15) continue;
    const t = Hid(x, y), b = Hid(x, y + 1), l = Vid(x, y), r = Vid(x + 1, y);
    switch (code) {
      case 1: case 14: link(l, b); break;
      case 2: case 13: link(b, r); break;
      case 3: case 12: link(l, r); break;
      case 4: case 11: link(t, r); break;
      case 6: case 9: link(t, b); break;
      case 7: case 8: link(t, l); break;
      case 5: link(t, r); link(l, b); break;
      case 10: link(t, l); link(b, r); break;
    }
  }
  const pos = (id) => {
    const c = id >> 1, x = c % W, y = (c / W) | 0;
    const p = id & 1 ? [x, y + 0.5] : [x + 0.5, y];
    return [(p[0] - 0.5) / M, (p[1] - 0.5) / M];
  };
  const seen = new Set();
  const loops = [];
  for (const start of adj.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    let prev = -1, cur = start;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      loop.push(pos(cur));
      const nb = adj.get(cur);
      const nxt = nb.find((n) => n !== prev && !seen.has(n));
      prev = cur; cur = nxt;
    }
    if (loop.length > 8) loops.push(loop);
  }
  return loops;
}

function chaikin(loop, it = 2) {
  let p = loop;
  for (let k = 0; k < it; k++) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = q;
  }
  return p;
}

// Punti a distanza costante lungo una polilinea (chiusa o aperta): [{p:[u,v], dir:[du,dv], s}]
function resample(poly, step, closed) {
  const pts = closed ? [...poly, poly[0]] : poly;
  const out = [];
  let acc = 0, next = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L === 0) continue;
    const dir = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    while (next <= acc + L) {
      const t = (next - acc) / L;
      out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], dir, s: next });
      next += step;
    }
    acc += L;
  }
  return { pts: out, length: acc };
}

// Punti casuali distanziati (almeno r) dentro una condizione
function scatter(rand, r, ok, tries = 6000) {
  const cell = r / Math.SQRT2, G = Math.ceil(1 / cell);
  const grid = new Map();
  const out = [];
  for (let t = 0; t < tries; t++) {
    const p = [rand(), rand()];
    if (!ok(p[0], p[1])) continue;
    const gx = Math.floor(p[0] / cell), gy = Math.floor(p[1] / cell);
    let good = true;
    for (let y = gy - 2; y <= gy + 2 && good; y++) for (let x = gx - 2; x <= gx + 2 && good; x++) {
      const q = grid.get(y * G + x);
      if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < r) good = false;
    }
    if (!good) continue;
    grid.set(gy * G + gx, p);
    out.push(p);
  }
  return out;
}

// Rumore "a valore" liscio (per la nuvola delle emissioni)
function valueNoise(seed) {
  const h = (x, y) => {
    let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const s = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = s(u - x0), fy = s(v - y0);
    const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
  };
}

// Ordine dentro ciascuna tacca: r = 0 per il più vicino al data center, 1 per il più lontano
function order(items, kKey = 'k', dKey = 'd', rKey = 'r') {
  const lo = {}, hi = {};
  for (const it of items) {
    const k = it[kKey];
    if (k == null) continue;
    lo[k] = Math.min(lo[k] ?? Infinity, it[dKey]);
    hi[k] = Math.max(hi[k] ?? -Infinity, it[dKey]);
  }
  for (const it of items) {
    const k = it[kKey];
    it[rKey] = k == null ? 0 : (it[dKey] - lo[k]) / ((hi[k] - lo[k]) || 1);
  }
  return items;
}

// ── Livello grafico: colore + canali di dati ────────────────────────────────────
class Layer {
  constructor(N) {
    this.N = N;
    this.canvas = makeCanvas(N);
    this.x = this.canvas.getContext('2d');
    this.aux = {};
    this.pad = Math.max(1.6, N / 1024); // i dati coprono anche il bordo sfumato del disegno
  }
  ch(name) {
    if (!this.aux[name]) {
      const c = makeCanvas(this.N).getContext('2d', { willReadFrequently: true });
      c.fillStyle = '#fff';
      c.fillRect(0, 0, this.N, this.N);
      this.aux[name] = c;
    }
    return this.aux[name];
  }
  // path(ctx) aggiunge le forme; style: { fill } oppure { stroke, width }; codes: { canale: 0–255 }
  draw(path, style, codes) {
    const x = this.x;
    x.beginPath(); path(x);
    if (style.fill) { x.fillStyle = style.fill; x.fill(); }
    if (style.stroke) {
      x.strokeStyle = style.stroke; x.lineWidth = style.width;
      x.lineCap = style.cap || 'round'; x.lineJoin = 'round'; x.stroke();
    }
    for (const name in codes) {
      const a = this.ch(name), v = codes[name], g = `rgb(${v},${v},${v})`;
      a.beginPath(); path(a);
      if (style.fill) { a.fillStyle = g; a.fill(); }
      a.strokeStyle = g; a.lineWidth = (style.stroke ? style.width : 0) + this.pad;
      a.lineCap = style.cap || 'round'; a.lineJoin = 'round'; a.stroke();
    }
  }
}

function pack(N, chans) {
  const out = new Uint8Array(N * N * 4).fill(255);
  chans.forEach((c, ci) => {
    if (!c) return;
    const [L, name] = c;
    if (!L.aux[name]) return;
    const d = L.aux[name].getImageData(0, 0, N, N).data;
    for (let i = 0, j = ci; i < d.length; i += 4, j += 4) out[j] = d[i];
  });
  return out;
}

// Risultato di un ambito: atlas 2N×2N (RGBA non premoltiplicato) + due texture di dati N×N
function finish(N, layers, aux1, aux2) {
  const atlas = makeCanvas(2 * N);
  const x = atlas.getContext('2d', { willReadFrequently: true });
  layers.forEach((L, i) => { if (L) x.drawImage(L.canvas, (i % 2) * N, Math.floor(i / 2) * N); });
  return { atlas: pixels(atlas), aux1: pack(N, aux1), aux2: pack(N, aux2), N, layers: layers.map((L) => (L ? L.canvas : null)) };
}

// ── Glifi ───────────────────────────────────────────────────────────────────────
const diamond = (x, cx, cy, s) => {
  x.moveTo(cx - s, cy); x.lineTo(cx, cy - s); x.lineTo(cx + s, cy); x.lineTo(cx, cy + s); x.closePath();
};

// ════════════════════════════════════════════════════════════════════════════════
export function buildEffects(m, N = 2048, traffic = null) {
  const f = N / 2048;   // le misure dei glifi sono pensate per una tavola di 2048 px
  const G = 512;        // risoluzione delle maschere di lavoro
  const R = rng(20251123);

  // ── Geometria di base ─────────────────────────────────────────────────────────
  const F = {
    dc: topFaces(m, 'DATACENTER'),
    case: topFaces(m, 'ABITAZIONI'),
    scuole: topFaces(m, 'SCUOLE'),
    campi: topFaces(m, 'CAMPI'),
    parchi: topFaces(m, 'PARCHI'),
    industrie: topFaces(m, 'INDUSTRIE'),
    cascine: topFaces(m, 'CASCINE'),
    strade: topFaces(m, 'STRADE'),
    reti: topFaces(m, 'RETI_ELETTRICHE', { all: true }),
    tralicci: topFaces(m, 'TRALICCI_ELETTRICITA'),
  };
  const zonePolys = (re) => topFaces(m, re, { all: true });

  const dcMask = raster([F.dc], G);
  const dcD = distance(dcMask, G);
  const dcd = sampler(dcD, G, 1 / G);           // distanza dal data center (unità tavola)
  let ox = 0, oy = 0, on = 0;
  for (let i = 0; i < G * G; i++) if (dcMask[i]) { ox += i % G; oy += (i / G) | 0; on++; }
  const O = on ? [(ox / on + 0.5) / G, (oy / on + 0.5) / G] : [0.41, 0.2];

  const campi = sampler(raster([F.campi], G), G);
  const parchi = sampler(raster([F.parchi], G), G);
  const builtMask = raster([F.case, F.scuole, F.industrie, F.cascine, F.dc, F.strade], G);
  const built = sampler(builtMask, G);
  const builtNear = sampler(distance(builtMask, G), G, 1 / G);

  // ── Centro abitato: case raggruppate, contorno ────────────────────────────────
  const houses = raster([F.case, F.scuole], G);
  const dH = distance(houses, G);
  const grown = new Uint8Array(G * G);
  for (let i = 0; i < G * G; i++) grown[i] = dH[i] < 0.03 * G ? 1 : 0;
  const outside = new Uint8Array(G * G);
  for (let i = 0; i < G * G; i++) outside[i] = grown[i] ? 0 : 1;
  const dOut = distance(outside, G);
  let town = new Uint8Array(G * G);
  for (let i = 0; i < G * G; i++) town[i] = dOut[i] > 0.018 * G ? 1 : 0;
  {
    // riempie i buchi
    const bg = new Uint8Array(G * G);
    for (let i = 0; i < G * G; i++) bg[i] = town[i] ? 0 : 1;
    const { lab } = label(bg, G);
    const border = new Set();
    for (let i = 0; i < G; i++) { border.add(lab[i]); border.add(lab[(G - 1) * G + i]); border.add(lab[i * G]); border.add(lab[i * G + G - 1]); }
    for (let i = 0; i < G * G; i++) if (bg[i] && !border.has(lab[i])) town[i] = 1;
    // via i gruppi piccoli (cascine isolate)
    const { lab: tl, areas } = label(town, G);
    for (let i = 0; i < G * G; i++) if (town[i] && areas[tl[i]] < 0.004 * G * G) town[i] = 0;
  }
  const inTown = sampler(town, G);
  const townD = sampler(distance(town, G), G, 1 / G);
  let tx = 0, ty = 0, tn = 0;
  for (let i = 0; i < G * G; i++) if (town[i]) { tx += i % G; ty += (i / G) | 0; tn++; }
  const T = tn ? [(tx / tn + 0.5) / G, (ty / tn + 0.5) / G] : [0.62, 0.72];
  const townLoops = contours(town, G).map((l) => chaikin(l, 3));

  // ── Aree di calore e rumore (oggetti dell'OBJ) ────────────────────────────────
  const zones = (names) => {
    const masks = names.map((re) => raster([zonePolys(re)], G));
    const z = new Int8Array(G * G).fill(-1);
    for (let i = 0; i < G * G; i++) {
      for (let k = 0; k < masks.length; k++) if (masks[k][i]) { z[i] = k + 1; break; }
    }
    return z;
  };
  const calZ = zones([/^calore_?2$/i, /^calore_?3$/i, /^calore_?4$/i]);
  for (let i = 0; i < G * G; i++) if (dcD[i] < 0.045 * G) calZ[i] = 0; // tacca 0: solo attorno al sito
  const calore = sampler(calZ, G);
  const rumore = sampler(zones([/^rumore_?2$/i, /^rumore_?3$/i, /^rumore_?4$/i]), G);

  const out = { origin: O, town: T, townLoops, N };

  // ════ SALUTE: rumore · calore · aria ════════════════════════════════════════
  {
    const Lcal = new Layer(N), Lrum = new Layer(N), Laria = new Layer(N), Lbird = new Layer(N);
    // calore: griglia di pallini, più grandi vicino al data center
    const sp = 13 * f, items = [];
    for (let y = sp / 2; y < N; y += sp) for (let x = sp / 2; x < N; x += sp) {
      const u = x / N, v = y / N, k = calore(u, v);
      if (k < 0) continue;
      const d = dcd(u, v);
      items.push({ k, d, x, y, rad: f * (2.0 + 3.6 * Math.max(0, 1 - d / 0.45)) });
    }
    order(items).forEach((it) => Lcal.draw((c) => { c.moveTo(it.x + it.rad, it.y); c.arc(it.x, it.y, it.rad, 0, TAU); },
      { fill: PALETTE.calore }, { a: enc(it.k, it.r) }));

    // rumore: onde concentriche attorno al data center, dentro le aree rumore2/3/4
    const ring = [];
    const cx = O[0] * N, cy = O[1] * N;
    for (let rho = 9 * f; rho < 1.5 * N; rho += 10 * f) {
      const n = Math.max(6, Math.ceil((TAU * rho) / (15 * f)));
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU, am = a0 + TAU / n / 2;
        const u = (cx + Math.cos(am) * rho) / N, v = (cy + Math.sin(am) * rho) / N;
        if (u < 0 || v < 0 || u > 1 || v > 1) continue;
        const k = rumore(u, v);
        if (k < 1) continue;
        ring.push({ k, d: dcd(u, v), rho, a0, a1: a0 + (TAU / n) * 0.72 });
      }
    }
    order(ring).forEach((it) => Lrum.draw((c) => { c.moveTo(cx + Math.cos(it.a0) * it.rho, cy + Math.sin(it.a0) * it.rho); c.arc(cx, cy, it.rho, it.a0, it.a1); },
      { stroke: PALETTE.rumore, width: 2.4 * f, cap: 'butt' }, { a: enc(it.k, it.r) }));

    // uccellini (tacca 0): spariscono quando arriva il rumore
    const birds = scatter(R, 0.045, (u, v) => rumore(u, v) >= 1 && !built(u, v) && dcd(u, v) > 0.01)
      .map(([u, v]) => ({ u, v, k: 0, d: dcd(u, v), kd: 1 }));
    order(birds); order(birds, 'kd', 'd', 'rd');
    birds.forEach((b) => {
      const x = b.u * N, y = b.v * N, w = 20 * f, h = 13 * f;
      Lbird.draw((c) => {
        c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.5, y - h, x, y);
        c.quadraticCurveTo(x + w * 0.5, y - h, x + w, y);
      }, { stroke: PALETTE.uccelli, width: 4 * f }, { a: enc(0, b.r), d: enc(1, b.rd) });
    });

    // aria: nuvola di quadratini che va dal data center verso il paese
    const noise = valueNoise(7);
    const dir = [T[0] - O[0], T[1] - O[1]], L = Math.hypot(dir[0], dir[1]);
    dir[0] /= L; dir[1] /= L;
    const sq = 22 * f, cells = [];
    const schools = F.scuole.map((p) => p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]));
    for (let y = 0; y < N; y += sq) for (let x = 0; x < N; x += sq) {
      const u = (x + sq / 2) / N, v = (y + sq / 2) / N;
      const px = u - O[0], py = v - O[1];
      const t = (px * dir[0] + py * dir[1]) / L, w = Math.abs(px * dir[1] - py * dir[0]);
      const tt = Math.max(0, t);
      let plume = t > -0.25 && t < 1.35 ? Math.exp(-((w / (0.04 + 0.1 * tt)) ** 2)) * (1 - 0.3 * Math.min(tt, 1)) : 0;
      plume = Math.max(plume, Math.exp(-((dcd(u, v) / 0.06) ** 2)));
      const nz = noise(u * 14, v * 14) * 0.6 + noise(u * 31, v * 31) * 0.4;
      const F2 = plume * (0.5 + 0.5 * R()) + nz * 0.3 - 0.06;
      let k = F2 > 0.78 ? 1 : F2 > 0.55 ? 2 : F2 > 0.38 ? 3 : null;
      if (k == null && schools.some((s) => Math.hypot(s[0] - u, s[1] - v) < 0.035) && nz > 0.35) k = 3; // bambini
      if (k == null) continue;
      cells.push({ x, y, k, d: Math.hypot(px, py), seed: Math.round(R() * 250) });
    }
    order(cells).forEach((c0) => Laria.draw((c) => c.rect(c0.x + sq * 0.04, c0.y + sq * 0.04, sq * 0.92, sq * 0.92),
      { fill: PALETTE.aria }, { a: enc(c0.k, c0.r), s: c0.seed }));

    out.salute = finish(N, [Lcal, Lrum, Laria, Lbird],
      [[Lcal, 'a'], [Lrum, 'a'], [Laria, 'a'], [Lbird, 'a']],
      [null, null, [Laria, 's'], [Lbird, 'd']]);
  }

  // ════ ECONOMIA: lavoro · traffico · valore delle case ═══════════════════════
  {
    const Lcase = new Layer(N), Lslit = new Layer(N), Llav = new Layer(N), Lsegni = new Layer(N);
    // case: colore del valore (tinta nello shader)
    const hs = F.case.map((p) => {
      const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
      return { p, k: 0, d: dcd(c[0], c[1]) };
    });
    order(hs).forEach((h) => Lcase.draw((c) => tracePolys(c, [h.p], N), { fill: '#ffffff' }, { a: enc(0, h.r) }));

    // fessure: le case perdono valore (prima le vicine, poi tutte)
    const HM = Math.min(N, 1024);
    const hm = sampler(raster([F.case], HM), HM);
    const sx = 6 * f, sy = 13 * f, slits = [];
    for (let y = 0, row = 0; y < N; y += sy, row++) for (let x = (row % 2) * sx / 2; x < N; x += sx) {
      const u = x / N, v = (y + 4 * f) / N;
      if (!hm(u, v)) continue;
      const d = dcd(u, v);
      slits.push({ x, y, d, k: d < 0.28 ? 2 : 3 });
    }
    order(slits).forEach((s) => Lslit.draw((c) => c.rect(s.x - 1 * f, s.y, 2 * f, 8 * f), { fill: '#ffffff' }, { a: enc(s.k, s.r) }));

    // posti di lavoro: cerchi nel paese, diminuiscono
    const jobs = scatter(R, 0.034, (u, v) => inTown(u, v) && hm(u, v)).map(([u, v]) => {
      const q = R();
      return { u, v, k: 0, d: dcd(u, v), kd: q < 0.45 ? 1 : q < 0.82 ? 2 : 3, rnd: R(), seed: Math.round(R() * 250) };
    });
    order(jobs); order(jobs, 'kd', 'rnd', 'rd');
    jobs.forEach((j) => {
      const x = j.u * N, y = j.v * N, r = 15 * f;
      Llav.draw((c) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); },
        { stroke: PALETTE.lavoro, width: 4.5 * f }, { a: enc(0, j.r), d: enc(j.kd, j.rd), s: j.seed });
      if (j.kd >= 2) { // tacca 3: i posti tolti restano segnati con una ×
        const s = 10 * f;
        Lsegni.draw((c) => { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); },
          { stroke: PALETTE.lavoro, width: 4 * f }, { a: enc(3, j.rnd) });
      }
    });

    // strade rovinate dai camion (crepe lungo i percorsi del traffico)
    if (traffic) {
      const cracks = [];
      traffic.paths.forEach((p) => {
        resample(p.points, 0.02, false).pts.forEach((q, i) => {
          if (i === 0) return;
          cracks.push({ ...q, k: i % 2 ? 2 : 3, d: dcd(q.p[0], q.p[1]) });
        });
      });
      order(cracks).forEach((q) => {
        const x = q.p[0] * N, y = q.p[1] * N, nx = -q.dir[1], ny = q.dir[0], s = 13 * f, t = 4.5 * f;
        Lsegni.draw((c) => {
          c.moveTo(x - nx * s, y - ny * s);
          c.lineTo(x - nx * s / 3 + q.dir[0] * t, y - ny * s / 3 + q.dir[1] * t);
          c.lineTo(x + nx * s / 3 - q.dir[0] * t, y + ny * s / 3 - q.dir[1] * t);
          c.lineTo(x + nx * s, y + ny * s);
        }, { stroke: PALETTE.crepe, width: 2.8 * f }, { a: enc(q.k, q.r) });
      });
    }
    out.economia = finish(N, [Lcase, Lslit, Llav, Lsegni],
      [[Lcase, 'a'], [Lslit, 'a'], [Llav, 'a'], [Lsegni, 'a']],
      [[Llav, 'd'], [Llav, 's'], null, null]);
  }

  // ════ ENERGIA: corrente in casa · bollette · tralicci ══════════════════════
  {
    const Lbol = new Layer(N), Lcont = new Layer(N), Ltr = new Layer(N);
    // bollette: case gialle, dal chiaro allo scuro (tinta nello shader)
    const hs = F.case.map((p) => {
      const c = p.reduce((s, q) => [s[0] + q[0] / p.length, s[1] + q[1] / p.length], [0, 0]);
      return { p, k: 0, d: dcd(c[0], c[1]), seed: Math.round(R() * 250) };
    });
    order(hs).forEach((h) => Lbol.draw((c) => tracePolys(c, [h.p], N), { fill: '#ffffff' }, { a: enc(0, h.r), s: h.seed }));

    // corrente in casa: contorno del centro abitato a crocette (come i tralicci)
    const step = 7 * f / N;
    townLoops.forEach((loop) => {
      // parte dal punto più vicino al data center
      let best = 0, bd = Infinity;
      loop.forEach((p, i) => { const d = Math.hypot(p[0] - O[0], p[1] - O[1]); if (d < bd) { bd = d; best = i; } });
      const ring = [...loop.slice(best), ...loop.slice(0, best)];
      const { pts, length } = resample(ring, step, true);
      let seed = 0, seg = -1;
      pts.forEach((q, i) => {
        const sg = Math.floor(q.s / 0.045);
        if (sg !== seg) { seg = sg; seed = Math.round(R() * 250); }
        const x = q.p[0] * N, y = q.p[1] * N, s = 3.6 * f;
        Lcont.draw((c) => { c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); },
          { stroke: i % 2 ? PALETTE.contorno : PALETTE.contornoB, width: 2.6 * f }, { a: enc(0, q.s / length), s: seed });
      });
    });

    // tralicci
    const RM = 512;
    const retiD = sampler(distance(raster([F.reti], RM), RM), RM, 1 / RM);
    const pyl = parts(m, 'TRALICCI_ELETTRICITA');
    const chainParts = pyl.filter((p) => Math.max(p.box[2] - p.box[0], p.box[3] - p.box[1]) > 0.06);
    const singles = pyl.filter((p) => !chainParts.includes(p)).map((p) => p.c);
    const stageAt = (u, v) => {
      const d = dcd(u, v);
      if (d < 0.17) return 1;
      if (d < 0.36 || townD(u, v) < 0.1) return 2;
      return 3;
    };
    const items = [];
    const crossAt = (u, v, k, d = dcd(u, v)) => items.push({ type: 'x', u, v, k, d });
    const chainAt = (a, b, k) => {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.round(L / 0.012));
      for (let i = 0; i < n; i++) {
        const p0 = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n];
        const p1 = [a[0] + (b[0] - a[0]) * (i + 1) / n, a[1] + (b[1] - a[1]) * (i + 1) / n];
        const kk = k ?? stageAt((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
        items.push({ type: 'c', a: p0, b: p1, k: kk, d: dcd((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2) });
      }
    };
    const line = (pts, k, spacing = 0.05, fromStart = true) => {
      for (let i = 1; i < pts.length; i++) chainAt(pts[i - 1], pts[i], k);
      const { pts: q } = resample(pts, spacing, false);
      q.forEach((p, i) => { if (i || fromStart) crossAt(p.p[0], p.p[1], k ?? stageAt(p.p[0], p.p[1])); });
    };

    // 1 · la linea fitta vicino al data center (tacca 0)
    chainParts.forEach((p) => {
      let mx = 0, my = 0;
      p.pts.forEach(([x, y]) => { mx += x; my += y; });
      mx /= p.pts.length; my /= p.pts.length;
      let sxx = 0, syy = 0, sxy = 0;
      p.pts.forEach(([x, y]) => { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); });
      const ang = 0.5 * Math.atan2(2 * sxy, sxx - syy), dx = Math.cos(ang), dy = Math.sin(ang);
      let lo = Infinity, hi = -Infinity;
      p.pts.forEach(([x, y]) => { const t = (x - mx) * dx + (y - my) * dy; lo = Math.min(lo, t); hi = Math.max(hi, t); });
      const r = 0.0107;
      const a = [mx + dx * (lo + r), my + dy * (lo + r)], b = [mx + dx * (hi - r), my + dy * (hi - r)];
      line([a, b], 0, 0.0213);
    });

    // 2–4 · tralicci esistenti e linee tra di loro (segue le reti elettriche dell'OBJ)
    singles.forEach(([u, v]) => crossAt(u, v, stageAt(u, v)));
    for (let i = 0; i < singles.length; i++) for (let j = i + 1; j < singles.length; j++) {
      const a = singles[i], b = singles[j], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 0.17) continue;
      let hit = 0;
      for (let t = 1; t < 10; t++) if (retiD(a[0] + (b[0] - a[0]) * t / 10, a[1] + (b[1] - a[1]) * t / 10) < 0.006) hit++;
      if (hit < 8) continue;
      chainAt(a, b);
      for (const t of [1 / 3, 2 / 3]) { // nuovi tralicci tra quelli esistenti
        const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t;
        crossAt(u, v, stageAt(u, v));
      }
    }
    // nuove linee: prima attorno al data center, poi verso il paese, poi su tutto il comune
    NEW_LINES.forEach(({ k, pts }) => line(pts, k, 0.045, false));

    order(items).forEach((it) => {
      const code = { a: enc(it.k, it.r) };
      if (it.type === 'x') {
        const x = it.u * N, y = it.v * N, s = 9 * f, o = 5 * f;
        Ltr.draw((c) => { for (const [ax, ay] of [[-o, -o], [o, o], [-o, o], [o, -o]]) diamond(c, x + ax, y + ay, s); }, { fill: PALETTE.traliccio }, code);
        Ltr.draw((c) => diamond(c, x, y, 8 * f), { fill: PALETTE.tralicciCentro }, code);
      } else {
        const ax = it.a[0] * N, ay = it.a[1] * N, bx = it.b[0] * N, by = it.b[1] * N;
        const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / (4.5 * f)));
        for (const col of [0, 1]) {
          Ltr.draw((c) => {
            for (let i = col; i <= n; i += 2) diamond(c, ax + (bx - ax) * i / n, ay + (by - ay) * i / n, 3.4 * f);
          }, { fill: col ? PALETTE.traliccio : PALETTE.tralicciCentro }, code);
        }
      }
    });
    out.energia = finish(N, [Lbol, Lcont, Ltr, null],
      [[Lbol, 'a'], [Lcont, 'a'], [Ltr, 'a'], null],
      [[Lbol, 's'], [Lcont, 's'], null, null]);
  }

  // ════ AMBIENTE: suolo · animali e piante · acqua sotto terra ════════════════
  {
    const Lfal = new Layer(N), Lsuo = new Layer(N), Lflo = new Layer(N);
    // acqua sotto terra: onde azzurre ovunque; si inquinano dal data center verso il comune
    const wx = 28 * f, wy = 18 * f, waves = [];
    for (let y = wy / 2, row = 0; y < N; y += wy, row++) for (let x = (row % 2) * wx / 2 + wx / 4; x < N; x += wx) {
      const u = x / N, v = y / N;
      if (builtNear(u, v) < 0.004) continue;
      const d = dcd(u, v);
      waves.push({ x, y, k: 0, d, kb: d < 0.1 ? 1 : (campi(u, v) && d < 0.5) ? 2 : 3 });
    }
    order(waves); order(waves, 'kb', 'd', 'rb');
    waves.forEach((w) => {
      const s = 6 * f, h = 3.6 * f;
      Lfal.draw((c) => { c.moveTo(w.x - s, w.y); c.quadraticCurveTo(w.x - s / 2, w.y - h, w.x, w.y); c.quadraticCurveTo(w.x + s / 2, w.y + h, w.x + s, w.y); },
        { stroke: '#ffffff', width: 2.4 * f }, { a: enc(0, w.r), b: enc(w.kb, w.rb) });
    });
    // pozzi (cascine)
    // un pozzo per cascina: gli edifici vicini sono la stessa cascina
    const farms = [];
    parts(m, 'CASCINE').forEach((p) => {
      const g = farms.find((q) => Math.hypot(q.c[0] / q.n - p.c[0], q.c[1] / q.n - p.c[1]) < 0.03);
      if (g) { g.c[0] += p.c[0]; g.c[1] += p.c[1]; g.n++; } else farms.push({ c: [...p.c], n: 1 });
    });
    const wells = farms.map((q) => ({ c: [q.c[0] / q.n, q.c[1] / q.n] })).map((p) => {
      const d = dcd(p.c[0], p.c[1]);
      return { u: p.c[0], v: p.c[1], k: 0, d, kb: d < 0.12 ? 1 : d < 0.35 ? 2 : 3 };
    });
    order(wells); order(wells, 'kb', 'd', 'rb');
    wells.forEach((w) => {
      const x = w.u * N, y = w.v * N, r = 11 * f;
      const code = { a: enc(0, w.r), b: enc(w.kb, w.rb) };
      Lfal.draw((c) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }, { stroke: '#ffffff', width: 3.2 * f }, code);
      Lfal.draw((c) => { c.moveTo(x + 3.5 * f, y); c.arc(x, y, 3.5 * f, 0, TAU); }, { fill: '#ffffff' }, code);
    });

    // suolo: quadratini verdi sui campi, che diventano cemento
    const cs = 12 * f, sqs = [];
    for (let y = 0; y < N; y += cs) for (let x = 0; x < N; x += cs) {
      const u = (x + cs / 2) / N, v = (y + cs / 2) / N, d = dcd(u, v);
      if (campi(u, v) && d < 0.42) sqs.push({ x, y, k: 0, d, kb: d < 0.035 ? 1 : d < 0.16 ? 2 : 3, kx: null });
      else if (!campi(u, v) && builtNear(u, v) > 0.008 && d > 0.006 && d < 0.07 && !inTown(u, v)) sqs.push({ x, y, k: 0, d, kb: null, kx: 1 }); // verde di compensazione
    }
    order(sqs); order(sqs, 'kb', 'd', 'rb'); order(sqs, 'kx', 'd', 'rx');
    sqs.forEach((s) => Lsuo.draw((c) => c.rect(s.x + 1.5 * f, s.y + 1.5 * f, 9 * f, 9 * f), { fill: '#ffffff' },
      { a: enc(0, s.r), b: enc(s.kb, s.rb), x: enc(s.kx, s.rx) }));

    // animali e piante: cerchi verdi che si allontanano e spariscono
    const wild = (u, v) => (campi(u, v) || parchi(u, v)) && builtNear(u, v) > 0.006;
    const fl = scatter(R, 0.05, wild).map(([u, v]) => {
      const d = dcd(u, v), q = R();
      const kd = d < 0.13 ? 1 : d < 0.35 ? (q < 0.6 ? 2 : 3) : (q < 0.25 ? 2 : q < 0.93 ? 3 : null);
      return { u, v, k: 0, d, kd, rnd: R() };
    });
    // si spostano poco più in là (compaiono alla tacca 1)
    scatter(R, 0.06, (u, v) => wild(u, v) && dcd(u, v) > 0.14 && dcd(u, v) < 0.24, 1500)
      .forEach(([u, v]) => fl.push({ u, v, k: 1, d: dcd(u, v), kd: R() < 0.5 ? 2 : 3, rnd: R() }));
    // nuovi spazi verdi vicino al sito (solo tacca 0)
    scatter(R, 0.04, (u, v) => builtNear(u, v) > 0.008 && !campi(u, v) && dcd(u, v) > 0.01 && dcd(u, v) < 0.07 && !inTown(u, v), 1500)
      .forEach(([u, v]) => fl.push({ u, v, k: 0, d: dcd(u, v), kd: 1, rnd: R() }));
    order(fl); order(fl, 'kd', 'd', 'rd');
    fl.forEach((p) => {
      const x = p.u * N, y = p.v * N, r = 13 * f;
      Lflo.draw((c) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }, { stroke: PALETTE.flora, width: 4 * f },
        { a: enc(p.k, p.r), d: enc(p.kd, p.rd) });
    });

    out.ambiente = finish(N, [Lfal, Lsuo, Lflo, null],
      [[Lfal, 'a'], [Lsuo, 'a'], [Lflo, 'a'], [Lsuo, 'x']],
      [[Lfal, 'b'], [Lsuo, 'b'], [Lflo, 'd'], null]);
  }

  out.basemap = pixels(drawBasemap(F, N));
  return out;
}

// Sovrappone alcuni livelli (es. per gli sfondi delle schermate iniziali): list = [[ambito, livello], ...]
export function composite(fx, list) {
  const N = fx.N, c = makeCanvas(N), x = c.getContext('2d', { willReadFrequently: true });
  list.forEach(([k, i]) => { const L = fx[k].layers[i]; if (L) x.drawImage(L, 0, 0); });
  return pixels(c);
}

// Toglie i riferimenti ai disegni intermedi (non servono più dopo composite)
export function strip(fx) {
  ['salute', 'economia', 'energia', 'ambiente'].forEach((k) => { delete fx[k].layers; });
  return fx;
}

// Nuove linee elettriche (coordinate 0–1 sulla tavola) e tacca in cui compaiono
const NEW_LINES = [
  { k: 1, pts: [[0.51, 0.2], [0.6, 0.15]] },
  { k: 1, pts: [[0.5, 0.29], [0.62, 0.33]] },
  { k: 2, pts: [[0.62, 0.33], [0.7, 0.5]] },
  { k: 2, pts: [[0.47, 0.31], [0.52, 0.46]] },
  { k: 2, pts: [[0.776, 0.261], [0.8, 0.48]] },
  { k: 3, pts: [[0.137, 0.482], [0.42, 0.6]] },
  { k: 3, pts: [[0.126, 0.58], [0.3, 0.92]] },
  { k: 3, pts: [[0.88, 0.6], [0.99, 0.82]] },
  { k: 3, pts: [[0.6, 0.99], [0.42, 0.86]] },
];

// ── Mappa di base (mini-mappa del pannello) ─────────────────────────────────────
function drawBasemap(F, N) {
  const c = makeCanvas(N), x = c.getContext('2d');
  x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, N, N);
  const fill = (polys, col) => { x.beginPath(); tracePolys(x, polys, N); x.fillStyle = col; x.fill(); };
  fill(F.campi, '#e9ece2');
  fill(F.parchi, '#d9e6cf');
  fill(F.strade, '#c3c3be');
  fill(F.reti, '#cfcfca');
  fill(F.tralicci, '#c4c4bf');
  fill(F.industrie, '#d2d2cd');
  fill(F.cascine, '#cbc7bf');
  fill(F.case, '#b3b3ae');
  fill(F.scuole, '#bdb8c4');
  fill(F.dc, '#2b2b2b');
  return c;
}
