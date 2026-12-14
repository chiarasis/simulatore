// Worker: scarica l'OBJ e disegna gli effetti in parallelo, senza bloccare la pagina.
// Riceve: { N, meshes }   Restituisce: { fx, meshes? }
import { loadMappa, meshArrays } from './mappa.js';
import { buildEffects } from './disegno.js';

const IN_WORKER = typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope;
if (IN_WORKER) self.onmessage = async (e) => {
  try {
    const res = await prepara(e.data, (p) => self.postMessage({ type: 'progress', p }));
    self.postMessage({ type: 'done', res }, transferList(res));
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.stack || err) });
  }
};

export async function prepara({ url, N, meshes }, onProgress) {
  const mappa = await loadMappa(url, (p) => onProgress(p * 0.8));
  onProgress(0.82);
  const fx = buildEffects(mappa, N);
  const res = { fx };
  if (meshes) res.meshes = meshArrays(mappa);
  onProgress(1);
  return res;
}

export function transferList(res) {
  const list = [];
  ['salute', 'economia', 'energia', 'ambiente'].forEach((k) => {
    const c = res.fx[k];
    list.push(c.atlas.buffer, c.aux1.buffer, c.aux2.buffer);
  });
  list.push(res.fx.basemap.buffer, res.fx.flora.townMask.buffer);
  if (res.meshes) res.meshes.forEach((m) => list.push(m.pos.buffer, m.nor.buffer));
  return list;
}
