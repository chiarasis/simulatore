// Gli ID corrispondono ai livelli isolabili nello shader di effects.js.
// Ogni vista indica il peso del centro abitato rispetto al data center e la larghezza in unità della scena.
export const PROJECTIONS = {
  salute: [[0, 'Calore', 0, 0.29, 1, 0.028], [1, 'Rumore', 0, 0.29, 0, 0.022], [2, 'Emissioni', 0.1, 0.33, 2, 0.035]],
  ambiente: [[3, 'Consumo di suolo', 0.30, 0.38], [5, 'Falda', 0.35, 0.43, 2], [4, 'Flora e fauna', 0.27, 0.37, 1]],
  economia: [[8, 'Svalutazione immobiliare', 1, 0.30, 2], [7, 'Movimento della comunità', 0.55, 0.46], [6, 'Posti di lavoro', 0, 0.21, 0]],
  energia: [[11, 'Tralicci', 0.35, 0.45, 2], [9, 'Pressione sulle case', 1, 0.30, 0], [10, 'Bollette', 1, 0.28, 1]],
};

export function projectionFromSearch(search) {
  const query = new URLSearchParams(search);
  const category = query.get('proiezione');
  const slot = query.get('effetto');
  if (!Object.hasOwn(PROJECTIONS, category) || slot === null || !/^[0-2]$/.test(slot)) return null;
  return projectionForSlot(category, Number(slot));
}

export function projectionForSlot(category, slot) {
  if (!Object.hasOwn(PROJECTIONS, category)) return null;
  const view = PROJECTIONS[category]?.[slot];
  if (!view) return null;
  const [effect, label, townWeight, span, bullet = slot, zoomPerLevel = 0] = view;
  return { category, slot, effect, label, townWeight, span, bullet, zoomPerLevel };
}

export function projectionWindows(category, step) {
  return PROJECTIONS[category].map(([, label], slot) => ({
    label,
    target: `clouded-projection-${slot}`,
    href: `index.html?proiezione=${category}&effetto=${slot}&tacca=${step}#alto`,
  }));
}
