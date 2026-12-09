import { showResult } from './risultato.js';
import * as THREE from 'three';
import { CATEGORIES, ORDER, MINIMAP_VIEW, SETTINGS } from './content.js';
import { makeEffectTextures, effectUniforms, createMapLayer, createEmissionsLayer, advance, CAT_KEYS } from './effects.js';
import { preparaEffetti } from './prepara.js';
import { createSync } from './sync.js';
import { createResultMap } from './mappa-risultato.js';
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

let stateFrame;
const sync = createSync((msg) => {
  if (msg.type === 'hello') sendState(); // la visualizzazione è appena stata aperta
});

function visibleCategories() {
  const show = {};
  ORDER.forEach((k) => { show[k] = touched.has(k); });
  return show;
}
function sendState() {
  cancelAnimationFrame(stateFrame);
  stateFrame = undefined;
  sync.send({ type: 'state', steps: { ...steps }, glide: { ...glide }, show: visibleCategories(), active });
}

// ── Navigazione tra le schermate ──────────────────────────────────────────────
const screens = [...document.querySelectorAll('.screen')];
let current = 1;
const titleVideo = document.getElementById('title-video');
function show(n) {
  current = n;
  if (n !== 2) instructionsVideo.pause();
  if (n === 1) titleVideo.play().catch(() => {});
  else titleVideo.pause();
  screens.forEach((s) => s.classList.toggle('active', +s.dataset.screen === n));
}
const instructionsVideo = document.getElementById('instructions-video');
function openControls() {
  if (current !== 2) return;
  show(5);
  bumpIdle();
}
document.getElementById('start').addEventListener('click', () => {
  show(2);
  instructionsVideo.currentTime = 0;
  instructionsVideo.play().catch(openControls);
});
instructionsVideo.addEventListener('ended', openControls);
instructionsVideo.addEventListener('error', openControls);
document.getElementById('restart').addEventListener('click', (e) => { e.stopPropagation(); reset(); });

function reset() {
  ORDER.forEach((k) => { steps[k] = 0; glide[k] = false; placeHandle(k); });
  touched.clear();
  document.querySelectorAll('.cat').forEach((c) => c.classList.remove('touched'));
  active = null;
  updateDetail();
  updateConfirm();
  sync.send({ type: 'reset' });
  sendState();
  show(1);
}

let idle;
function bumpIdle() {
  clearTimeout(idle);
  idle = setTimeout(() => { if (current !== 1 && current !== 2) reset(); }, IDLE_RESET_MS);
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
    <div class="handle"></div>`;
  slidersEl.appendChild(cat);
  els[key] = { cat, track: cat.querySelector('.track'), handle: cat.querySelector('.handle'), hit: cat.querySelector('.hit') };
  placeHandle(key);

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
  if (changed && stateFrame === undefined) stateFrame = requestAnimationFrame(sendState);
}

// ── Conferma ─────────────────────────────────────────────────────────────────
const confirmBtn = document.getElementById('confirm');
function updateConfirm() {
  confirmBtn.disabled = touched.size < ORDER.length;
}
confirmBtn.addEventListener('click', () => {
  if (confirmBtn.disabled) return;
  sendState();
  sync.send({ type: 'confirm', steps: { ...steps } });
  showResult(steps);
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
let renderResult;
const resultLoading = document.getElementById('result-loading');

// modello ed effetti vengono preparati in parallelo (js/lavoro.js): i bottoni rispondono subito
loadPaths().then(async (tdata) => {
  const { fx, meshes } = await preparaEffetti({ N: 1024, meshes: true });
  const tex = makeEffectTextures(fx, renderer);
  uniforms = effectUniforms(tex, fx.origin, -1, fx.town);
  scene.add(createMapLayer(uniforms, tex.basemap));
  const dots = { plane: 'xy', scale: 1, lift: 0.01 };
  comunita = createComunitaMesh(tdata.paths, fx.comunita, dots);
  lavoro = createJobsMesh(fx.lavoro, dots);
  flora = createFloraMesh(fx.flora, dots);
  scene.add(comunita, lavoro, flora, createEmissionsLayer(uniforms));
  cam.position.z = 0.5;
  applyView();
  try {
    renderResult = createResultMap(document.getElementById('result-model'), tex, fx, meshes, tdata.paths);
    renderResult(0, steps); // prepara geometrie, texture e shader mentre il pannello è aperto
    resultLoading.hidden = true;
  } catch (error) {
    console.error(error);
    renderResult = undefined;
    resultLoading.textContent = 'Modello 3D non disponibile.';
  }
  loop();
}).catch((err) => {
  console.error(err);
  resultLoading.textContent = 'Modello 3D non disponibile.';
});

const clock = new THREE.Clock();
let lastActive = null;
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (current === 8) {
    renderResult?.(dt, steps);
    requestAnimationFrame(loop);
    return;
  }
  const u = uniforms;
  // la mini-mappa mostra solo l'ambito con cui si sta interagendo (il modello 3D mostra tutti quelli toccati)
  const focus = active;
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
