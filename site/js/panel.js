import { showResult } from './risultato.js';
import * as THREE from 'three';
import { CATEGORIES, ORDER, SETTINGS } from './content.js';
import { makeEffectTextures } from './effects.js';
import { createStudioRenderer } from '../vendor/nuvola-generativa/motore.js';
import { preparaEffetti } from './prepara.js';
import { createSync } from './sync.js';
import { createResultMap } from './mappa-risultato.js';
import { loadPaths } from './comunita.js';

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
let active = null;          // ultimo ambito toccato (mostrato sullo sfondo)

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
document.getElementById('skip-instructions').addEventListener('click', openControls);
instructionsVideo.addEventListener('ended', openControls);
instructionsVideo.addEventListener('error', openControls);
document.getElementById('restart').addEventListener('click', (e) => { e.stopPropagation(); reset(); });

function reset() {
  ORDER.forEach((k) => { steps[k] = 0; glide[k] = false; placeHandle(k); });
  touched.clear();
  document.querySelectorAll('.cat').forEach((c) => c.classList.remove('touched'));
  active = null;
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
const TRACK_LEFT = 1;
const TRACK_WIDTH = 551;
const TRACK_X0 = 6;     // centro della maniglia al minimo (px dal bordo sinistro della barra)
const TRACK_SPAN = TRACK_WIDTH - 2 * TRACK_X0; // corsa della maniglia
const TOPS = [135, 293, 451, 609];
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
  els[key].hit.setAttribute('aria-valuetext', String(Math.round(steps[key]) + 1));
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

// Il motore dello sfondo usa le proprie coordinate e non dipende dal modello.
const renderEffects = createStudioRenderer(
  document.getElementById('panel-effects'), 1230, 855, Math.min(window.devicePixelRatio || 1, 2),
);
let renderResult;
const resultLoading = document.getElementById('result-loading');

Promise.all([loadPaths(), preparaEffetti({ N: 1024, meshes: true })])
  .then(([{ paths }, { fx, meshes }]) => {
    renderResult = createResultMap(document.getElementById('result-model'), makeEffectTextures(fx), fx, meshes, paths);
    renderResult(0, steps);
    resultLoading.hidden = true;
  })
  .catch((error) => {
    console.error(error);
    resultLoading.textContent = 'Modello 3D non disponibile.';
  });

const clock = new THREE.Clock();
let lastActive = null;
let reveal = 0;
let renderedAt = -Infinity;
function loop() {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (current === 8) renderResult?.(dt, steps);
  if (current === 5 && clock.elapsedTime - renderedAt >= 1 / 30) {
    const category = active ?? ORDER[0];
    const level = steps[category];
    if (category !== lastActive) {
      lastActive = category;
      reveal = level === 0 ? 1 : 0;
    }
    const elapsed = Math.min(0.1, clock.elapsedTime - renderedAt);
    reveal = Math.min(1, reveal + elapsed / 1.8);
    renderEffects(category, level, level === 0 ? 1 : reveal, clock.elapsedTime);
    renderedAt = clock.elapsedTime;
  }
  requestAnimationFrame(loop);
}
loop();

if (location.hash === '#parametri') {
  show(5);
  bumpIdle();
}
sendState();
