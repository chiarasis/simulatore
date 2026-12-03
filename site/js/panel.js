import * as THREE from 'three';
import { CATEGORIES, ORDER, MINIMAP_VIEW, SETTINGS } from './content.js';
import { makeEffectTextures, effectUniforms, createEmissionsLayer, FX_GLSL, advance, CAT_KEYS } from './effects.js';
import { preparaEffetti } from './prepara.js';
import { createSync } from './sync.js';
import { projectionWindows } from './proiezioni.js';
import { loadPaths, createComunitaMesh } from './comunita.js';
import { createJobsMesh, createFloraMesh } from './entita.js';

const IDLE_RESET_MS = 3 * 60 * 1000; // dopo 3 minuti senza interazioni torna alla copertina
const MAX_LEVEL = SETTINGS.maxLevel;        // estremi degli scenari: 0–3

// ── Scala la tavola 1230×855 per riempire la finestra ──────────────────────────
const stage = document.getElementById('stage');
function fit() {
  const s = Math.min(window.innerWidth / 1230, window.innerHeight / 855);
  stage.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

// ── Stato ─────────────────────────────────────────────────────────────────────
const steps = Object.fromEntries(ORDER.map((k) => [k, 0])); // posizione continua per ambito (0–3)
const glide = Object.fromEntries(ORDER.map((k) => [k, false]));
const touched = new Set();  // ambiti con cui si è interagito
let active = null;          // ultimo ambito toccato (mostrato nella mini-mappa)
let solo = null;            // ambito scelto col bottone "solo": sul modello si vede solo questo

let stateFrame;
const sync = createSync((msg) => {
  if (msg.type === 'hello') sendState(); // la visualizzazione è appena stata aperta
});

function visibleCategories() {
  const show = {};
  ORDER.forEach((k) => { show[k] = solo ? k === solo : touched.has(k); });
  return show;
}
function sendState() {
  cancelAnimationFrame(stateFrame);
  stateFrame = undefined;
  sync.send({ type: 'state', steps: { ...steps }, glide: { ...glide }, show: visibleCategories(), active });
}

// bottone "solo": mostra sul modello solo quell'ambito (di nuovo per tornare a tutti)
function setSolo(key) {
  solo = key;
  ORDER.forEach((k) => els[k].cat.classList.toggle('solo-on', k === solo));
  sendState();
}

// ── Navigazione tra le schermate ──────────────────────────────────────────────
const screens = [...document.querySelectorAll('.screen')];
let current = 1;
function show(n) {
  current = n;
  screens.forEach((s) => s.classList.toggle('active', +s.dataset.screen === n));
}
document.querySelectorAll('[data-next]').forEach((el) => {
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (current < 5) show(current + 1);
  });
});
document.getElementById('restart').addEventListener('click', (e) => { e.stopPropagation(); reset(); });

function reset() {
  ORDER.forEach((k) => { steps[k] = 0; glide[k] = false; placeHandle(k); });
  touched.clear();
  document.querySelectorAll('.cat').forEach((c) => c.classList.remove('touched'));
  active = null; setSolo(null);
  updateDetail();
  updateConfirm();
  sync.send({ type: 'reset' });
  sendState();
  show(1);
}

let idle;
function bumpIdle() {
  clearTimeout(idle);
  idle = setTimeout(() => { if (current !== 1) reset(); }, IDLE_RESET_MS);
}
['pointerdown', 'pointermove'].forEach((ev) => window.addEventListener(ev, bumpIdle, { passive: true }));

// ── Slider continui ─────────────────────────────────────────────
const TRACK_LEFT = 68;
const TRACK_WIDTH = 551;
const TRACK_X0 = 6;     // centro della maniglia al minimo (px dal bordo sinistro della barra)
const TRACK_SPAN = TRACK_WIDTH - 2 * TRACK_X0; // corsa della maniglia
const TOPS = [220, 377, 535, 688];
const slidersEl = document.getElementById('sliders');
const els = {};

ORDER.forEach((key, i) => {
  const cat = document.createElement('div');
  cat.className = 'cat';
  cat.style.top = TOPS[i] + 'px';
  cat.innerHTML = `
    <div class="label">${CATEGORIES[key].label}</div>
    <div class="question" id="question-${key}">${CATEGORIES[key].question}</div>
    <div class="track"></div>
    <div class="hit" role="slider" aria-label="${CATEGORIES[key].label}" aria-describedby="question-${key}" aria-valuemin="0" aria-valuemax="${MAX_LEVEL}" tabindex="0"></div>
    <div class="handle"></div>
    <button class="solo" type="button" aria-label="Mostra solo ${CATEGORIES[key].label}">solo</button>`;
  slidersEl.appendChild(cat);
  els[key] = { cat, track: cat.querySelector('.track'), handle: cat.querySelector('.handle'), hit: cat.querySelector('.hit') };
  placeHandle(key);

  cat.querySelector('.solo').addEventListener('click', (e) => {
    e.stopPropagation();
    if (solo === key) { setSolo(null); return; }
    touched.add(key);
    cat.classList.add('touched');
    active = key;
    updateConfirm();
    updateDetail();
    setSolo(key);
  });

  const hit = els[key].hit;
  const levelAt = (clientX) => {
    const r = els[key].track.getBoundingClientRect();
    const x = (clientX - r.left) / (r.width / TRACK_WIDTH);
    const v = Math.max(0, Math.min(1, (x - TRACK_X0) / TRACK_SPAN));
    return v * MAX_LEVEL;
  };
  let pressX;
  hit.addEventListener('pointerdown', (e) => {
    hit.setPointerCapture(e.pointerId);
    cat.classList.add('dragging');
    pressX = e.clientX;
    interact(key, levelAt(e.clientX), true);
  });
  hit.addEventListener('pointermove', (e) => {
    if (!hit.hasPointerCapture(e.pointerId)) return;
    if (pressX !== undefined && Math.abs(e.clientX - pressX) < 3) return;
    pressX = undefined;
    interact(key, levelAt(e.clientX));
  });
  const end = (e) => {
    if (!hit.hasPointerCapture(e.pointerId)) return;
    hit.releasePointerCapture(e.pointerId);
    cat.classList.remove('dragging');
  };
  hit.addEventListener('pointerup', end);
  hit.addEventListener('pointercancel', end);
  hit.addEventListener('keydown', (e) => {
    const increment = MAX_LEVEL / 100;
    const values = {
      ArrowRight: steps[key] + increment, ArrowUp: steps[key] + increment,
      ArrowLeft: steps[key] - increment, ArrowDown: steps[key] - increment,
      Home: 0, End: MAX_LEVEL,
    };
    if (!Object.hasOwn(values, e.key)) return;
    e.preventDefault();
    bumpIdle();
    interact(key, Math.max(0, Math.min(MAX_LEVEL, values[e.key])));
  });
});

function placeHandle(key) {
  els[key].handle.style.left = (TRACK_LEFT + TRACK_X0 + TRACK_SPAN * steps[key] / MAX_LEVEL) + 'px';
  els[key].hit.setAttribute('aria-valuenow', steps[key]);
  els[key].hit.setAttribute('aria-valuetext', CATEGORIES[key].scenarios[scenarioIndex(key)].title);
}

function interact(key, step, animate = false) {
  const changed = glide[key] !== animate || steps[key] !== step || active !== key || !touched.has(key);
  touched.add(key);
  els[key].cat.classList.add('touched');
  active = key;
  steps[key] = step;
  glide[key] = animate;
  placeHandle(key);
  updateConfirm();
  updateDetail();
  if (solo && solo !== key) setSolo(null); // si muove un altro ambito: si torna a vederli tutti
  else if (changed && stateFrame === undefined) stateFrame = requestAnimationFrame(sendState);
}

// ── Conferma ─────────────────────────────────────────────────────────────────
const confirmBtn = document.getElementById('confirm');
const splitBtn = document.getElementById('split-effects');
const projectionDialog = document.getElementById('projection-links');
splitBtn.addEventListener('click', () => {
  if (!active) return;
  const list = projectionDialog.querySelector('ul');
  list.replaceChildren();
  projectionWindows(active, steps[active]).forEach(({ label, href, target }, i) => {
    const features = `popup,width=920,height=720,left=${60 + i * 40},top=${60 + i * 40}`;
    if (window.open(href, target, features)) return;
    const item = document.createElement('li');
    const link = document.createElement('a');
    Object.assign(link, { href, target, textContent: label });
    item.appendChild(link);
    list.appendChild(item);
  });
  if (list.children.length) projectionDialog.showModal();
});
function updateConfirm() {
  confirmBtn.disabled = touched.size < ORDER.length;
  splitBtn.disabled = !active;
}
confirmBtn.addEventListener('click', () => {
  if (confirmBtn.disabled) return;
  setSolo(null);
  sync.send({ type: 'confirm', steps: { ...steps } });
  show(8);
});

// ── Dettaglio: testi ─────────────────────────────────────────────────────────
const detail = document.getElementById('detail');
const dTitle = document.getElementById('detail-title');
const dList = document.getElementById('detail-list');
let lastText = '';
function scenarioIndex(key) {
  return Math.round(steps[key]);
}
function updateDetail() {
  if (!active) { detail.classList.add('hidden'); lastText = ''; return; }
  detail.classList.remove('hidden');
  const idx = scenarioIndex(active);
  const key = active + ':' + idx;
  if (key === lastText) return;
  lastText = key;
  const sc = CATEGORIES[active].scenarios[idx];
  dTitle.textContent = sc.title;
  dList.innerHTML = sc.bullets.map((b) => `<li>${b}</li>`).join('');
}

// ── Mini-mappa: solo l'ultimo ambito toccato ─────────────────────────────────
const mmCanvas = document.getElementById('minimap');
const renderer = new THREE.WebGLRenderer({ canvas: mmCanvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * 1.5);
renderer.setSize(423, 353, false);
const scene = new THREE.Scene();
const MM_ASPECT = 423 / 353;
const cam = new THREE.OrthographicCamera(0, 1, 0, 1, -1, 1); // spazio uv della tavola (y verso il basso)
const view = { cx: 0.5, cy: 0.5, w: 1 };
let uniforms = null;
const goal = new THREE.Vector4();

function applyView() {
  const h = view.w / MM_ASPECT;
  cam.left = view.cx - view.w / 2; cam.right = view.cx + view.w / 2;
  cam.top = view.cy - h / 2; cam.bottom = view.cy + h / 2; // top < bottom: y verso il basso
  cam.updateProjectionMatrix();
}

const glideGoal = new THREE.Vector4();
const goalShow = new THREE.Vector4();
let comunita = null, lavoro = null, flora = null;

// modello ed effetti vengono preparati in parallelo (js/lavoro.js): i bottoni rispondono subito
loadPaths().then(async (tdata) => {
  const { fx, backgrounds } = await preparaEffetti({ N: 1024, backgrounds: BACKGROUNDS });
  paintBackgrounds(fx.N, backgrounds);
  const tex = makeEffectTextures(fx, renderer);
  uniforms = { ...effectUniforms(tex, fx.origin, -1, fx.town), uBase: { value: tex.basemap } };
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0.5, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uBase;
      varying vec2 vUv;
      ${FX_GLSL}
      void main() {
        vec3 col = texture(uBase, vUv).rgb;
        col = applyEffects(col, vUv);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(geo, mat));
  const dots = { plane: 'xy', scale: 1, lift: 0.01 };
  comunita = createComunitaMesh(tdata.paths, fx.comunita, dots);
  lavoro = createJobsMesh(fx.lavoro, dots);
  flora = createFloraMesh(fx.flora, dots);
  scene.add(comunita, lavoro, flora, createEmissionsLayer(uniforms));
  cam.position.z = 0.5;
  applyView();
  loop();
}).catch((err) => console.error(err));

// Sfondi delle schermate iniziali: livelli degli effetti, disegnati dal modello
const BACKGROUNDS = {
  1: [['ambiente', 2], ['energia', 1], ['economia', 2], ['energia', 2]],
  2: [['ambiente', 2], ['energia', 2], ['salute', 2]],
  3: [['salute', 1], ['economia', 2], ['energia', 1]],
  4: [['energia', 2], ['salute', 2], ['ambiente', 2], ['salute', 0]],
};
function paintBackgrounds(N, backgrounds) {
  document.querySelectorAll('.mapbg').forEach((el) => {
    const px = backgrounds[el.dataset.bg];
    if (!px) return;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), N, N), 0, 0);
    el.appendChild(c);
    requestAnimationFrame(() => el.classList.add('ready'));
  });
}

const clock = new THREE.Clock();
let lastActive = null;
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  const u = uniforms;
  // la mini-mappa mostra solo l'ambito con cui si sta interagendo (il modello 3D mostra tutti quelli toccati)
  const focus = solo || active;
  CAT_KEYS.forEach((key, i) => {
    goal.setComponent(i, steps[key]);
    glideGoal.setComponent(i, glide[key] ? 1 : 0);
    goalShow.setComponent(i, key === focus ? 1 : 0);
  });
  if (focus && focus !== lastActive) {
    Object.assign(view, MINIMAP_VIEW[focus]);
    applyView();
  }
  lastActive = focus;
  advance(u.uStep.value, goal, u.uShow.value, goalShow, dt, glideGoal);
  u.uTime.value = clock.elapsedTime;
  if (comunita) {
    comunita.userData.update(dt, u.uStep.value.y, u.uShow.value.y);
    lavoro.userData.update(dt, u.uStep.value.y, u.uShow.value.y);
    flora.userData.update(dt, u.uStep.value.w, u.uShow.value.w);
  }
  renderer.render(scene, cam);
  requestAnimationFrame(loop);
}

sendState();
