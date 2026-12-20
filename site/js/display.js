import { createProjectionVideos } from './video-proiezioni.js';
import { calibrateProjector } from './calibrazione.js';
import { CATEGORIES, ORDER } from './content.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { makeEffectTextures, effectUniforms, createMapLayer, createEmissionsLayer, advance, CAT_KEYS } from './effects.js';
import { createModel } from './modello3d.js';
import { preparaEffetti } from './prepara.js';
import { createSync } from './sync.js';
import { projectionForSlot, projectionFromSearch, projectionWindows } from './proiezioni.js';
import { loadPaths, createComunitaMesh } from './comunita.js';
import { createJobsMesh, createFloraMesh } from './entita.js';

const projector = document.documentElement.classList.contains('projector');
let projection = projector ? null : projectionFromSearch(location.search);
document.documentElement.classList.toggle('effect-projection', Boolean(projection));
const canvas = document.getElementById('scene');
const projectorBase = { value: 1 };
const setProjectorOutline = projector ? calibrateProjector(canvas, {
  toggleFullscreen,
  onEffectsOnly: (enabled) => { projectorBase.value = enabled ? 0 : 1; },
}) : null;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(projector || projection ? '#000000' : '#ecece8');

const scene = new THREE.Scene();
const camera = projector || projection
  ? new THREE.OrthographicCamera(-0.25, 0.25, 0.25, -0.25, 0.005, 20)
  : new THREE.PerspectiveCamera(32, 1, 0.005, 20);
let controls;
let projectionAnchors;
let healthZoomLevel = 0;

function frameProjection() {
  const aspect = window.innerWidth / window.innerHeight;
  let span = projection.span + projection.zoomPerLevel * healthZoomLevel;
  const halfHeightPerSpan = 1 / (2 * Math.max(aspect, 1));
  if (projectionAnchors) {
    const { origin, town } = projectionAnchors;
    const weight = projection.townWeight;
    const x = (origin[0] + (town[0] - origin[0]) * weight - 0.5) * 0.5;
    const z = (origin[1] + (town[1] - origin[1]) * weight - 0.5) * 0.5;
    const tilt = 0.22;
    if (projection.zoomPerLevel) {
      // Mantieni l'inquadratura all'interno del piano anche quando si allarga.
      const maxHalfWidth = 0.245 - Math.abs(x);
      const maxHalfHeight = (0.245 - Math.abs(z)) / Math.hypot(1, tilt);
      span = Math.min(span, maxHalfWidth / (halfHeightPerSpan * aspect), maxHalfHeight / halfHeightPerSpan);
    }
    camera.position.set(x, 1, z + tilt);
    camera.lookAt(x, 0, z);
  }
  const halfHeight = span * halfHeightPerSpan;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.updateProjectionMatrix();
}
if (projector) {
  camera.position.set(0, 1, 0);
  camera.up.set(0, 0, -1); // nord in alto, come nella mappa del pannello
  camera.lookAt(0, 0, 0);
} else if (projection) {
  camera.position.set(0, 1, 0.22);
  camera.lookAt(0, 0, 0);
} else {
  camera.position.set(0.05, 0.62, 0.72);
  if (location.hash === '#alto') camera.position.set(0, 1.05, 0.0001); // vista dall'alto (per controllare gli effetti)
  controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0, 0.0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.12;
  controls.maxDistance = 2.2;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.autoRotate = false; // il modello si muove solo con il mouse
}

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  if (projector) {
    const side = Math.min(w, h);
    renderer.setSize(side, side, false);
    return;
  }
  renderer.setSize(w, h, false);
  if (projection) frameProjection();
  else {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}
window.addEventListener('resize', resize);
resize();

// ── Stato ricevuto dal pannello ─────────────────────────────────────────────────
// steps: posizione continua 0–3 per ambito · show: ambiti da mostrare (solo quelli toccati;
// mentre si muove uno slider, solo quell'ambito)
const target = new THREE.Vector4(0, 0, 0, 0);
const glide = new THREE.Vector4();
const show = new THREE.Vector4(0, 0, 0, 0); // ambiti da mostrare (0/1): la comparsa è animata
let uniforms = null;

let mapState = {};
let selectedFilter = null;
const filterButtons = new Map();
const splitButton = document.getElementById('split-effects');
const showProjectionVideos = projection
  ? createProjectionVideos(document.getElementById('projection-videos'), document.getElementById('projection-audio')) : null;
let projectionReady = false;
let projectionVideoLevel;

function applyState(msg) {
  mapState = msg;
  for (const [key, button] of filterButtons) button.setAttribute('aria-pressed', key === selectedFilter);

  if (projection) {
    const previousEffect = projection.effect;
    projection = projectionForSlot(msg.active, projection.slot) || projection;
    if (projection.effect !== previousEffect) frameProjection();
    if (uniforms) uniforms.uEffect.value = projection.effect;
    document.title = `${projection.label} · The Clouded Issue`;
    const level = Math.max(0, Math.min(3, Math.round(Number(msg.steps?.[projection.category]) || 0)));
    document.getElementById('effect-description').textContent =
      CATEGORIES[projection.category].scenarios[level].bullets[projection.bullet];
    projectionVideoLevel = level + 1;
    if (projectionReady) showProjectionVideos(projection.effect, projectionVideoLevel, projection.slot);
  }
  CAT_KEYS.forEach((k, i) => {
    target.setComponent(i, Math.max(0, Math.min(3, +(msg.steps && msg.steps[k]) || 0)));
    glide.setComponent(i, msg.glide?.[k] ? 1 : 0);
    show.setComponent(i, (projection ? k === projection.category : selectedFilter ? k === selectedFilter : msg.show?.[k]) ? 1 : 0);
  });
}

if (projection) {
  const initialStep = new URLSearchParams(location.search).get('tacca');
  applyState({ steps: { [projection.category]: initialStep } });
}

const sync = createSync((msg) => {
  if (msg.type === 'state') applyState(msg);
  if (msg.type === 'reset') {
    selectedFilter = null;
    applyState({});
  }
});
sync.send({ type: 'hello' });

const openButton = document.getElementById('open');
function toggleFullscreen() {
  if (document.fullscreenElement) return document.exitFullscreen();
  if (document.fullscreenEnabled) return document.documentElement.requestFullscreen();
}

if (projector) {
  document.title = 'Proiezione di Lacchiarella';
  document.addEventListener('dblclick', toggleFullscreen);
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'f' && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) {
      toggleFullscreen();
    }
  });
} else if (!projection) {
  const service = document.getElementById('map-service');
  const dialog = document.getElementById('projection-links');
  const darkMap = document.getElementById('dark-map');
  const backgroundPreference = 'clouded-map-dark-background';
  function updateMapBackground() {
    document.documentElement.classList.toggle('dark-map', darkMap.checked);
    renderer.setClearColor(darkMap.checked ? '#181818' : '#ecece8');
  }
  try {
    darkMap.checked = localStorage.getItem(backgroundPreference) === '1';
  } catch { /* La preferenza resta disponibile per questa pagina. */ }
  updateMapBackground();
  darkMap.addEventListener('change', () => {
    updateMapBackground();
    try {
      localStorage.setItem(backgroundPreference, darkMap.checked ? '1' : '0');
    } catch { /* La preferenza resta disponibile per questa pagina. */ }
  });
  service.hidden = false;
  for (const key of ORDER) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = CATEGORIES[key].label;
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      selectedFilter = selectedFilter === key ? null : key;
      applyState(mapState);
    });
    service.querySelector('.map-filters').appendChild(button);
    filterButtons.set(key, button);
  }
  const blockedLinks = dialog.querySelector('ul');
  splitButton.addEventListener('click', () => {
    const category = selectedFilter || mapState.active || ORDER[0];
    blockedLinks.replaceChildren();
    projectionWindows(category, mapState.steps?.[category] ?? 0).forEach(({ label, href, target }, i) => {
      const features = `popup,width=920,height=720,left=${60 + i * 40},top=${60 + i * 40}`;
      if (window.open(href, target, features)) return;
      const item = document.createElement('li');
      const link = document.createElement('a');
      Object.assign(link, { href, target, textContent: label });
      item.appendChild(link);
      blockedLinks.appendChild(item);
    });
    if (blockedLinks.children.length) dialog.showModal();
  });
  const projectorButton = document.getElementById('open-projector');
  projectorButton.hidden = false;
  projectorButton.addEventListener('click', () => {
    const win = window.open('index.html?schermo=proiettore', 'clouded-projector', 'popup,width=920,height=720');
    if (win) win.focus();
  });
  openButton.addEventListener('click', () => {
    const w = 1230, h = 855;
    const win = window.open('panel.html', 'clouded-panel', `width=${w},height=${h},left=${Math.max(0, screen.availWidth - w)},top=0`);
    if (win) win.focus();
  });
}

// ── Caricamento: modello, poi disegno degli effetti ───────────────────────────
const pct = document.getElementById('pct');
const pbar = document.getElementById('pbar');
const loader = document.getElementById('loader');
const ltext = document.querySelector('#loader .t');
const progress = (p) => {
  const v = Math.min(99, Math.round(p * 100));
  pct.textContent = v + '%';
  pbar.style.width = v + '%';
};

let comunita = null, lavoro = null, flora = null;

loadPaths().then(async (tdata) => {
  // Il worker prepara gli effetti e, per la vista 3D, anche i triangoli del modello.
  const { fx, meshes } = await preparaEffetti({ N: projection ? 1024 : 2048, meshes: !projector }, (p) => {
    if (p > 0.8) ltext.firstChild.textContent = 'Preparazione degli effetti… ';
    progress(p);
  });
  if (projection) {
    projectionAnchors = { origin: fx.origin, town: fx.town };
    frameProjection();
  }
  const textures = makeEffectTextures(fx, renderer);
  uniforms = effectUniforms(textures, fx.origin, projection?.effect, fx.town);
  const dots = { plane: 'xz', scale: 0.5, lift: 0.0012 };
  comunita = createComunitaMesh(tdata.paths, fx.comunita, dots);
  lavoro = createJobsMesh(fx.lavoro, dots);
  flora = createFloraMesh(fx.flora, dots);
  scene.add(comunita, lavoro, flora, createEmissionsLayer(uniforms, { ground: true, lift: 0.0012 }));
  if (projector) {
    const map = createMapLayer(uniforms, textures.basemap, projectorBase);
    map.rotation.x = Math.PI / 2;
    map.scale.setScalar(0.5);
    map.position.set(-0.25, 0, -0.25);
    scene.add(map);
    setProjectorOutline(fx.municipalLoops.length ? fx.municipalLoops : fx.townLoops, fx.municipalLoops.length > 0);
  } else {
    scene.add(createModel(meshes, uniforms, projection ? { DATACENTER: '#c4c4bf' } : {}));
  }
  progress(1);
  pct.textContent = '100%';
  setTimeout(() => {
    loader.classList.add('done');
    projectionReady = true;
    if (projection) showProjectionVideos(projection.effect, projectionVideoLevel, projection.slot);
  }, 150);
}).catch((err) => {
  console.error(err);
  pct.textContent = '— errore di caricamento (apri il sito tramite server.js)';
});

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (uniforms) {
    advance(uniforms.uStep.value, target, uniforms.uShow.value, show, dt, glide);
    uniforms.uTime.value = clock.elapsedTime;
    const step = uniforms.uStep.value, vis = uniforms.uShow.value;
    if (projection?.zoomPerLevel) {
      const nextZoom = THREE.MathUtils.damp(healthZoomLevel, step.x, 6, dt);
      if (Math.abs(nextZoom - healthZoomLevel) > 0.0001) {
        healthZoomLevel = nextZoom;
        frameProjection();
      }
    }
    const only = (effect, v) => (!projection || projection.effect === effect ? v : 0);
    comunita.userData.update(dt, step.y, only(7, vis.y));
    lavoro.userData.update(dt, step.y, only(6, vis.y));
    flora.userData.update(dt, step.w, only(4, vis.w));
  }
  controls?.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
