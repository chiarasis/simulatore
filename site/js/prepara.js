// Prepara modello ed effetti nel worker (js/lavoro.js), così l'interfaccia resta reattiva.
// Se il browser non supporta il worker, fa lo stesso lavoro nella pagina.
import { MODEL_URL } from './mappa.js';

export function preparaEffetti(opts, onProgress = () => {}) {
  opts = { url: new URL(MODEL_URL, location.href).href, ...opts };
  return new Promise((resolve, reject) => {
    let worker;
    try {
      if (typeof OffscreenCanvas === 'undefined') throw new Error('OffscreenCanvas non disponibile');
      worker = new Worker(new URL('./lavoro.js', import.meta.url), { type: 'module' });
    } catch (e) {
      console.warn('Worker non disponibile, preparo gli effetti nella pagina:', e.message);
      nellaPagina(opts, onProgress).then(resolve, reject);
      return;
    }
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') onProgress(m.p);
      else if (m.type === 'done') { worker.terminate(); resolve(m.res); }
      else if (m.type === 'error') {
        worker.terminate();
        console.warn('Errore nel worker, preparo gli effetti nella pagina:', m.message);
        nellaPagina(opts, onProgress).then(resolve, reject);
      }
    };
    worker.onerror = (e) => {
      e.preventDefault();
      worker.terminate();
      console.warn('Worker non avviato, preparo gli effetti nella pagina:', e.message);
      nellaPagina(opts, onProgress).then(resolve, reject);
    };
    worker.postMessage(opts);
  });
}

async function nellaPagina(opts, onProgress) {
  const { prepara } = await import('./lavoro.js');
  return prepara(opts, onProgress);
}
