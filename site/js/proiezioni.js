// Gli ID corrispondono ai livelli isolabili nello shader di effects.js.
export const PROJECTIONS = {
  salute: [[0, 'Calore'], [1, 'Rumore'], [2, 'Emissioni']],
  ambiente: [[3, 'Consumo di suolo'], [4, 'Flora e fauna'], [5, 'Falda']],
  economia: [[6, 'Posti di lavoro'], [7, 'Movimento della comunità'], [8, 'Svalutazione immobiliare']],
  energia: [[9, 'Pressione sulle case'], [10, 'Bollette'], [11, 'Tralicci']],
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
  const [effect, label] = PROJECTIONS[category][slot];
  return { category, slot, effect, label };
}

export function projectionWindows(category, step) {
  return PROJECTIONS[category].map(([, label], slot) => ({
    label,
    target: `clouded-projection-${slot}`,
    href: `index.html?proiezione=${category}&effetto=${slot}&tacca=${step}#alto`,
  }));
}
