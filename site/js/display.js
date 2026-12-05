import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { makeEffectTextures, effectUniforms, createMapLayer, createEmissionsLayer, FX_GLSL, advance, CAT_KEYS } from './effects.js';
import { buildMeshes } from './modello3d.js';
import { preparaEffetti } from './prepara.js';
import { createSync } from './sync.js';
import { projectionForSlot, projectionFromSearch } from './proiezioni.js';
import { loadPaths, createComunitaMesh } from './comunita.js';
import { createJobsMesh, createFloraMesh } from './entita.js';

// ── Colori degli oggetti del modello OBJ (nomi degli oggetti in Blender) ───────
const OBJECT_COLORS = {
  BASE: '#f1f1ed',
  COMUNE: '#ecece8',
  CAMPI: '#e4e5de',
  RETI_ELETTRICHE: '#c2c2bd',
  TRALICCI_ELETTRICITA: '#a8a8a3',
  "CORSI_D'ACQUA": '#b4cdd4',
  PARCHI: '#d6e2cd',
  INDUSTRIE: '#e2e2dd',
  CASCINE: '#dcd9d2',
  ABITAZIONI: '#f7f7f4',
  SCUOLE: '#f0eee9',
  STRADE: '#c9c9c4',
  DATACENTER: '#2b2b2b',
};
// Oggetti dell'OBJ da non mostrare: sagome piatte delle aree di calore e rumore (usate per disegnare gli effetti)
const HIDDEN_OBJECTS = /^(calore|rumore)/i;
const VERTICAL_EXAGGERATION = 1; // >1 per accentuare le altezze degli edifici

const projector = document.documentElement.classList.contains('projector');
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(projector ? '#000000' : '#ecece8');

const scene = new THREE.Scene();
const camera = projector
  ? new THREE.OrthographicCamera(-0.25, 0.25, 0.25, -0.25, 0.005, 20)
  : new THREE.PerspectiveCamera(32, 1, 0.005, 20);
let controls;
if (projector) {
  camera.position.set(0, 1, 0);
  camera.up.set(0, 0, -1); // nord in alto, come nella mappa del pannello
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
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ── Stato ricevuto dal pannello ─────────────────────────────────────────────────
// steps: posizione continua 0–3 per ambito · show: ambiti da mostrare (solo quelli toccati;
// mentre si muove uno slider, solo quell'ambito)
const target = new THREE.Vector4(0, 0, 0, 0);
const glide = new THREE.Vector4();
let projection = projector ? null : projectionFromSearch(location.search);
const show = new THREE.Vector4(0, 0, 0, 0); // ambiti da mostrare (0/1): la comparsa è animata
let uniforms = null;

function applyState(msg) {
  if (projection) {
    projection = projectionForSlot(msg.active, projection.slot) || projection;
    if (uniforms) uniforms.uEffect.value = projection.effect;
    document.title = `${projection.label} · The Clouded Issue`;
    document.getElementById('view-label').textContent = projection.label;
  }
  CAT_KEYS.forEach((k, i) => {
    target.setComponent(i, Math.max(0, Math.min(3, +(msg.steps && msg.steps[k]) || 0)));
    glide.setComponent(i, msg.glide?.[k] ? 1 : 0);
    show.setComponent(i, (projection ? k === projection.category : msg.show?.[k]) ? 1 : 0);
  });
}

if (projection) {
  const initialStep = new URLSearchParams(location.search).get('tacca');
  applyState({ steps: { [projection.category]: initialStep } });
}

const sync = createSync((msg) => {
  if (msg.type === 'state') applyState(msg);
  if (msg.type === 'reset') applyState({});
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
} else if (projection) {
  openButton.textContent = 'Schermo intero';
  openButton.hidden = !document.fullscreenEnabled;
  openButton.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', () => {
    openButton.textContent = document.fullscreenElement ? 'Esci da schermo intero' : 'Schermo intero';
  });
} else {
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

// ── Materiale del modello: colore base + effetti proiettati dall'alto ──────────
function makeMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uColor: { value: new THREE.Color(color) } },
    vertexShader: /* glsl */`
      varying vec3 vPos;
      varying vec3 vNormal;
      void main() {
        vPos = position;
        vNormal = normalize(normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor;
      varying vec3 vPos;
      varying vec3 vNormal;
      ${FX_GLSL}
      void main() {
        vec2 uv = vec2((vPos.x + 0.25) / 0.5, (vPos.z + 0.25) / 0.5);
        vec3 col = applyEffects(uColor, uv);
        vec3 n = normalize(vNormal);
        if (n.y < -0.5) n = -n;                    // facce orientate verso il basso: trattale come superfici in piano
        float l = 0.80 + 0.22 * max(dot(n, normalize(vec3(-0.35, 1.0, 0.45))), 0.0);
        l -= 0.14 * (1.0 - abs(n.y));              // pareti verticali un po' più scure
        gl_FragColor = vec4(col * l, 1.0);
      }`,
    side: THREE.DoubleSide,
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
function addModel(meshes) {
  const obj = buildMeshes(meshes);
  const layerOrder = Object.keys(OBJECT_COLORS);
  obj.traverse((m) => {
    if (!m.isMesh) return;
    const name = m.name;
    if (HIDDEN_OBJECTS.test(name)) { m.visible = false; return; }
    m.material = makeMaterial(OBJECT_COLORS[name] || '#dddddd');
    m.renderOrder = layerOrder.indexOf(name);
    // piccolo offset per evitare lo "z-fighting" tra strati quasi complanari
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -1 * Math.max(0, layerOrder.indexOf(name));
    m.material.polygonOffsetUnits = -1 * Math.max(0, layerOrder.indexOf(name));
  });
  obj.scale.y = VERTICAL_EXAGGERATION;
  scene.add(obj);
}

loadPaths().then(async (tdata) => {
  // Il worker prepara gli effetti e, per la vista 3D, anche i triangoli del modello.
  const { fx, meshes } = await preparaEffetti({ N: projection ? 1024 : 2048, meshes: !projector }, (p) => {
    if (p > 0.8) ltext.firstChild.textContent = 'Preparazione degli effetti… ';
    progress(p);
  });
  const textures = makeEffectTextures(fx, renderer);
  uniforms = effectUniforms(textures, fx.origin, projection?.effect, fx.town);
  const dots = { plane: 'xz', scale: 0.5, lift: 0.0012 };
  comunita = createComunitaMesh(tdata.paths, fx.comunita, dots);
  lavoro = createJobsMesh(fx.lavoro, dots);
  flora = createFloraMesh(fx.flora, dots);
  scene.add(comunita, lavoro, flora, createEmissionsLayer(uniforms, { ground: true, lift: 0.0012 }));
  if (projector) {
    const map = createMapLayer(uniforms, textures.basemap);
    map.rotation.x = Math.PI / 2;
    map.scale.setScalar(0.5);
    map.position.set(-0.25, 0, -0.25);
    scene.add(map);
  } else {
    addModel(meshes);
  }
  progress(1);
  pct.textContent = '100%';
  setTimeout(() => loader.classList.add('done'), 150);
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
