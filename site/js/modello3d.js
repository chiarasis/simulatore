// Costruisce il modello 3D dai triangoli preparati dal worker (js/lavoro.js)
import * as THREE from 'three';
import { FX_GLSL } from './effects.js';

export function buildMeshes(meshes) {
  const group = new THREE.Group();
  for (const o of meshes) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(o.nor, 3));
    if (!o.hasNormals) g.computeVertexNormals();
    const mesh = new THREE.Mesh(g);
    mesh.name = o.name;
    group.add(mesh);
  }
  return group;
}

// ── Colori degli oggetti del modello OBJ (nomi degli oggetti in Blender) ───────
const OBJECT_COLORS = {
  BASE: '#f1f1ed',
  COMUNE: '#ecece8',
  CAMPI: '#e4e5de',
  RETI_ELETTRICHE: '#c2c2bd',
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
const HIDDEN_OBJECTS = /^(calore|rumore|TRALICCI_ELETTRICITA)/i;
const VERTICAL_EXAGGERATION = 1; // >1 per accentuare le altezze degli edifici

// ── Materiale del modello: colore base + effetti proiettati dall'alto ──────────
function makeMaterial(color, uniforms) {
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

export function createModel(meshes, uniforms, colors = {}) {
  const obj = buildMeshes(meshes);
  const layerOrder = Object.keys(OBJECT_COLORS);
  obj.traverse((m) => {
    if (!m.isMesh) return;
    const name = m.name;
    if (HIDDEN_OBJECTS.test(name)) { m.visible = false; return; }
    m.material = makeMaterial(colors[name] || OBJECT_COLORS[name] || '#dddddd', uniforms);
    m.renderOrder = layerOrder.indexOf(name);
    // piccolo offset per evitare lo "z-fighting" tra strati quasi complanari
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = -1 * Math.max(0, layerOrder.indexOf(name));
    m.material.polygonOffsetUnits = -1 * Math.max(0, layerOrder.indexOf(name));
  });
  obj.scale.y = VERTICAL_EXAGGERATION;
  return obj;
}
