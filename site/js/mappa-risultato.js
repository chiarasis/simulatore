import * as THREE from 'three';
import { CAT_KEYS, effectUniforms, createEmissionsLayer } from './effects.js';
import { createModel } from './modello3d.js';
import { createComunitaMesh } from './comunita.js';
import { createJobsMesh, createFloraMesh } from './entita.js';

export function createResultMap(canvas, textures, fx, meshes, paths) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(934, 391, false);
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const halfWidth = 0.20 * 934 / 391;
  const camera = new THREE.OrthographicCamera(-halfWidth, halfWidth, 0.20, -0.20, 0.005, 20);
  let angle = Math.atan2(0.65, 0.80);
  const radius = Math.hypot(0.65, 0.80);
  const uniforms = effectUniforms(textures, fx.origin, -1, fx.town);
  const dots = { plane: 'xz', scale: 0.5, lift: 0.0012 };
  const community = createComunitaMesh(paths, fx.comunita, dots);
  const jobs = createJobsMesh(fx.lavoro, dots);
  const flora = createFloraMesh(fx.flora, dots);
  scene.add(createModel(meshes, uniforms), community, jobs, flora,
    createEmissionsLayer(uniforms, { ground: true, lift: 0.0012 }));
  uniforms.uShow.value.setScalar(1);

  return (dt, steps) => {
    CAT_KEYS.forEach((key, i) => uniforms.uStep.value.setComponent(i, steps[key]));
    angle += dt * (2 * Math.PI / 42);
    camera.position.set(radius * Math.sin(angle), 0.47, radius * Math.cos(angle));
    camera.lookAt(0, 0, 0);
    const motionDelta = dt * 1.65;
    uniforms.uTime.value += motionDelta;
    community.userData.update(motionDelta, steps.economia, 1);
    jobs.userData.update(motionDelta, steps.economia, 1);
    flora.userData.update(motionDelta, steps.ambiente, 1);
    renderer.render(scene, camera);
  };
}
