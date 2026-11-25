// Costruisce il modello 3D dai triangoli preparati dal worker (js/lavoro.js)
import * as THREE from 'three';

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
