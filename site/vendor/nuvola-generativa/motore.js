// Motore grafico di Nuvola generativa, limitato ai parametri dello studio.
// Origine: https://andreaferrario28.github.io/Nuvola-generativa/index.html

const STUDIO_EFFECT_COLORS = {
  property: '#527FF8',
  jobs: '#0098BA',
  traffic: '#00516D',
  community: '#006CA6',
  soil: '#61C37B',
  brownfield: '#653D3F',
  flora: '#008F50',
  water: '#2CC6C6',
  contaminatedWater: '#7A400F',
  pylons: '#E2FF18',
  pylonCenter: '#FAE035',
  houses: '#FAE035',
  bills: '#DAB000',
  emissions: '#FFA4E3',
  heat: '#FF5C40',
  noise: '#9C226F'
};

// Sagome isolate di CAMPI da chiarasis/simulatore (6049ed4), centrate e normalizzate.
const STUDIO_FIELD_OUTLINES = [
  {"ratio":0.719,"points":[[-0.239,-0.5],[-0.103,-0.484],[0.142,-0.425],[0.444,-0.292],[0.494,-0.254],[0.5,-0.189],[0.384,-0.141],[0.427,-0.074],[0.395,-0.053],[0.205,0.021],[0.175,-0.025],[-0.209,0.117],[-0.01,0.473],[-0.147,0.5],[-0.156,0.476],[-0.229,0.488],[-0.5,-0.399]]},
  {"ratio":1.178,"points":[[0.091,-0.5],[0.151,-0.433],[0.361,-0.084],[0.445,0.001],[0.5,0.102],[0.363,0.156],[0.191,0.249],[0.166,0.286],[-0.204,0.5],[-0.5,-0.192]]},
  {"ratio":0.992,"points":[[0.476,-0.5],[0.475,-0.445],[0.464,-0.393],[0.425,-0.366],[0.359,-0.355],[0.308,-0.341],[0.285,-0.308],[0.296,-0.273],[0.328,-0.247],[0.351,-0.219],[0.36,-0.19],[0.349,-0.161],[0.323,-0.138],[0.293,-0.041],[0.298,0.017],[0.318,0.041],[0.352,0.05],[0.389,0.046],[0.417,0.036],[0.436,0.026],[0.449,0.032],[0.455,0.063],[0.455,0.11],[0.475,0.188],[0.5,0.262],[0.25,0.392],[0.226,0.422],[0.052,0.5],[-0.061,0.313],[-0.131,0.183],[-0.5,-0.332],[-0.495,-0.41]]},
  {"ratio":0.592,"points":[[0.393,-0.5],[0.5,-0.49],[0.433,0.172],[0.348,0.165],[0.346,0.13],[0.201,0.12],[0.064,0.299],[0.151,0.355],[0.099,0.476],[-0.375,0.5],[-0.368,0.328],[-0.308,0.257],[-0.277,0.179],[-0.278,0.143],[-0.346,0.087],[-0.395,0.025],[-0.445,-0.068],[-0.462,-0.143],[-0.398,-0.168],[-0.392,-0.239],[-0.428,-0.296],[-0.5,-0.362],[0.039,-0.492]]},
  {"ratio":2.373,"points":[[-0.447,-0.5],[-0.339,-0.358],[-0.095,-0.121],[0.052,-0.058],[0.48,-0.101],[0.5,0.5],[0.279,0.479],[0.049,0.473],[-0.018,0.399],[-0.098,0.274],[-0.27,0.087],[-0.317,0.035],[-0.346,0.056],[-0.431,0.006],[-0.435,-0.017],[-0.438,-0.075],[-0.5,-0.128],[-0.468,-0.473],[-0.462,-0.494]]},
  {"ratio":0.846,"points":[[0.104,-0.5],[0.145,-0.462],[0.223,-0.436],[0.5,0.055],[0.223,0.354],[0.293,0.5],[0.166,0.471],[0.133,0.449],[-0.001,0.422],[-0.158,0.404],[-0.5,-0.268]]},
  {"ratio":0.663,"points":[[0.021,-0.5],[0.5,0.286],[0.119,0.5],[-0.178,0.481],[-0.198,0.428],[-0.401,-0.111],[-0.5,-0.37]]},
  {"ratio":0.668,"points":[[0.055,-0.5],[0.222,-0.314],[0.5,0.347],[-0.109,0.5],[-0.5,-0.129],[-0.126,-0.268],[-0.066,-0.304],[-0.141,-0.432]]},
  {"ratio":1.838,"points":[[-0.094,-0.5],[0.015,-0.428],[0.142,-0.404],[0.286,-0.292],[0.357,-0.125],[0.389,-0.109],[0.464,-0.19],[0.5,-0.111],[0.5,0.031],[0.43,0.135],[0.418,0.197],[0.086,0.5],[-0.147,0.178],[-0.206,0.176],[-0.283,0.299],[-0.372,0.398],[-0.432,0.258],[-0.5,0.043],[-0.5,-0.062],[-0.223,-0.322]]},
  {"ratio":0.835,"points":[[0.063,-0.5],[0.5,0.303],[-0.147,0.5],[-0.5,-0.248]]},
  {"ratio":0.823,"points":[[0.019,-0.5],[0.058,-0.408],[0.16,-0.222],[0.211,-0.225],[0.26,-0.239],[0.5,0.113],[-0.072,0.5],[-0.5,-0.316],[-0.463,-0.327],[-0.473,-0.359]]},
  {"ratio":0.819,"points":[[-0.078,-0.5],[0.5,0.235],[-0.098,0.5],[-0.176,0.345],[-0.37,0.261],[-0.418,0.106],[-0.418,-0.127],[-0.425,-0.202],[-0.462,-0.256],[-0.5,-0.284]]},
  {"ratio":1.373,"points":[[0.309,-0.5],[0.337,-0.49],[0.352,-0.455],[0.352,-0.398],[0.352,-0.331],[0.358,-0.282],[0.5,0.124],[-0.153,0.5],[-0.202,0.473],[-0.5,-0.167],[-0.492,-0.208],[-0.155,-0.245],[-0.065,-0.253],[-0.021,-0.284],[0.012,-0.365],[0.044,-0.406],[0.088,-0.431],[0.168,-0.468],[0.203,-0.474]]},
  {"ratio":0.845,"points":[[-0.174,-0.5],[0.5,-0.354],[0.459,-0.256],[0.452,0.205],[-0.069,0.498],[-0.1,0.5],[-0.126,0.407],[-0.077,0.342],[-0.026,0.275],[-0.052,0.216],[-0.27,0.093],[-0.16,0.02],[-0.178,-0.19],[-0.266,-0.305],[-0.366,-0.314],[-0.454,-0.266],[-0.5,-0.318]]},
  {"ratio":0.598,"points":[[-0.066,-0.5],[0.5,0.294],[-0.146,0.5],[-0.313,0.052],[-0.5,-0.391]]},
  {"ratio":1.213,"points":[[-0.041,-0.5],[0.5,0.241],[0.403,0.279],[0.144,0.5],[0.071,0.426],[-0.05,0.394],[-0.154,0.32],[-0.359,0.286],[-0.405,0.107],[-0.5,-0.052]]}
];


const EFFECTS_CONFIG = [
  // ECONOMIA
  {
    id: 'valore-immobiliare',
    name: 'Valore immobiliare',
    category: 'economia',
    color: STUDIO_EFFECT_COLORS.property,
    shape: 'property-diamond',
    defaultLogic: 'property-grid',
    intensity: 62,
  },
  {
    id: 'posti-di-lavoro',
    name: 'Posti di lavoro',
    category: 'economia',
    color: STUDIO_EFFECT_COLORS.jobs,
    shape: 'job-circle',
    defaultLogic: 'cluster-scatter',
    maxDots: 81,
    intensity: 55,
  },

  {
    id: 'comunita',
    name: 'Movimento della comunità',
    category: 'economia',
    color: STUDIO_EFFECT_COLORS.community,
    shape: 'community-dot',
    defaultLogic: 'community-scatter',
    intensity: 95,
  },

  // AMBIENTE
  {
    id: 'consumo-suolo',
    name: 'Consumo di suolo',
    category: 'ambiente',
    shape: 'field-grid',
    defaultLogic: 'field-parcels',
    color: STUDIO_EFFECT_COLORS.soil,
    brownfield: 0,
    fieldSpacing: 25,
    fieldGrouping: 'single',
    intensity: 60,
  },
  {
    id: 'flora-fauna',
    name: 'Flora e fauna',
    category: 'ambiente',
    color: STUDIO_EFFECT_COLORS.flora,
    shape: 'flora-dot',
    defaultLogic: 'flora-scatter',
    maxDots: 155,
    intensity: 55,
  },
  {
    id: 'falda',
    name: 'Falda',
    category: 'ambiente',
    color: STUDIO_EFFECT_COLORS.water,
    contamination: 50,
    rivers: 2,
    riverWidth: 50,
    meander: 50,
    courseSeed: 0,
    shape: 'aquifer-ribbon',
    defaultLogic: 'water-traces',
  },

  // ENERGIA E SERVIZI
  {
    id: 'tralicci',
    name: 'Tralicci',
    category: 'energia',
    color: STUDIO_EFFECT_COLORS.pylons,
    shape: 'pylon',
    defaultLogic: 'branching-pylons',
    intensity: 68
  },
  {
    id: 'pressione-rete',
    name: 'Case e bollette',
    category: 'energia',
    color: STUDIO_EFFECT_COLORS.houses,
    shape: 'house-outline',
    defaultLogic: 'settlements',
    intensity: 60,
  },
  // SALUTE E VIVIBILITÀ
  {
    id: 'emissioni',
    name: 'Emissioni',
    category: 'salute',
    color: STUDIO_EFFECT_COLORS.emissions,
    shape: 'square',
    defaultLogic: 'emission-scatter',
    intensity: 72,
  },
  {
    id: 'calore',
    name: 'Calore',
    category: 'salute',
    color: STUDIO_EFFECT_COLORS.heat,
    shape: 'halftone',
    defaultLogic: 'heat-island',
    mergeDots: false,
    intensity: 76,
  },
  {
    id: 'rumore',
    name: 'Rumore',
    category: 'salute',
    color: STUDIO_EFFECT_COLORS.noise,
    defaultLogic: 'diagonal-bands',
    waves: 'none',
    intensity: 62,
  }
];

const HOUSE_FOOTPRINTS = [
  'M-.5 -.45H-.04V-.24H.5V.31H.16V.46H-.5Z',
  'M-.48 -.43H.18V-.16H.47V.44H-.48Z',
  'M-.46 -.37H.46V.36H-.46Z',
  'M-.5 -.48H.5V.43H.11V.07H-.11V.43H-.5Z',
  'M-.51 -.27L-.17 -.27V-.47H.34V-.12H.49V.45H-.51Z',
  'M-.46 -.25L-.08 -.48L.45 -.30V.42H-.46Z'
].map(d => [{ d, path: new Path2D(d) }]);

function diamondPath(x, y, radius) {
  return `M${x - radius} ${y} L${x} ${y - radius} ${x + radius} ${y} ${x} ${y + radius}Z`;
}

// Moduli del simulatore, applicati alle posizioni generate dallo studio.
const PYLON_MOTIF = [
  { d: [[-.17, -.17], [.17, .17], [-.17, .17], [.17, -.17]]
    .map(([x, y]) => diamondPath(x, y, .33)).join(' '), fill: STUDIO_EFFECT_COLORS.pylons },
  { d: diamondPath(0, 0, .28), fill: STUDIO_EFFECT_COLORS.pylonCenter }
];
const VECTOR_MOTIFS = {
  pylon: PYLON_MOTIF,
  'property-diamond': [{ d: diamondPath(0, 0, .44) }]
};
for (const motif of Object.values(VECTOR_MOTIFS)) {
  for (const stroke of motif) stroke.path = new Path2D(stroke.d);
}

function getVectorMotif(item) {
  if (item.house !== undefined) return HOUSE_FOOTPRINTS[item.house];
  return VECTOR_MOTIFS[item.shape];
}

function getMotifStrokeWidth(item, part) {
  return item.shape === 'house-outline' ? 0.12 : item.motifStroke ?? part.strokeWidth;
}

function getPylonDash(line) {
  return [line.strokeWidth * .78, line.strokeWidth * .54];
}


const HALFTONE_RADIUS_RATIO = 0.52;
const JOB_STROKE_RATIO = 0.28;
const JOB_RADIUS_RATIO = (1 - JOB_STROKE_RATIO) / 2;
const FLORA_RADIUS_RATIO = 0.49;

const RENDER_ORDER_IDS = [
  'calore', 'consumo-suolo', 'falda', 'rumore', 'emissioni', 'valore-immobiliare',
  'posti-di-lavoro', 'flora-fauna', 'pressione-rete', 'tralicci', 'comunita'
];

const state = { variation: 42, categoryScales: { salute: 1.62, economia: 1.36, energia: 1.36, ambiente: 1.36 } };

function createRNG(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth deterministic 2D noise for organic zones & plumes
function hash2D(ix, iy, seed) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2D(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x, y, seed) {
  return noise2D(x, y, seed) * 0.65 + noise2D(x * 2.1, y * 2.1, seed + 17) * 0.35;
}

/* ======================================================================
   4. COMPOSITION HELPERS
   ====================================================================== */

function getFreeAnchor(effectIndex) {
  // Gli strati partono da zone diverse e conservano la posizione durante le modifiche.
  const offset = Math.floor(hash2D(12, 91, state.variation) * 12);
  const zone = (effectIndex * 5 + offset) % 12;
  return {
    x: (zone % 3 + 0.10 + hash2D(effectIndex, 53, state.variation) * 0.80) / 3,
    y: (Math.floor(zone / 3) + 0.10 + hash2D(effectIndex, 79, state.variation) * 0.80) / 4
  };
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function effectLevel(intensity) {
  return clamp(intensity / 200, 0, 1) * 3;
}

function scenarioValue(stops, level) {
  const lower = Math.min(2, Math.floor(level));
  return stops[lower] + (stops[lower + 1] - stops[lower]) * (level - lower);
}

function settlementAreas(W, H, properties, seed = state.variation) {
  const cellW = W * .30, cellH = H * .30, span = Math.min(W, H);
  const swap = hash2D(0, 71, state.variation) > .5 ? 1 : 0;
  const areas = [];
  for (let index = 0; index < 9; index++) {
    const col = index % 3, row = Math.floor(index / 3);
    // Assegna ogni zona a un solo effetto, mantenendo lo stesso profilo per entrambe le famiglie.
    if (((col + row + swap) % 2 === 1) !== properties) continue;
    const angle = (hash2D(index, 4, seed) - .5) * 1.25;
    areas.push({
      x: W * .05 + cellW * (col + .5 + (hash2D(index, 1, seed) - .5) * .10),
      y: H * .05 + cellH * (row + .5 + (hash2D(index, 2, seed) - .5) * .10),
      hw: cellW * .40, hh: cellH * .40,
      rx: Math.min(cellW * .31, span * .15) * (.8 + .25 * hash2D(index, 3, seed)),
      ry: Math.min(cellH * .31, span * .15) * (.8 + .25 * hash2D(index, 5, seed)),
      angle, cos: Math.cos(angle), sin: Math.sin(angle),
      bend: (hash2D(index, 6, seed) - .5) * .84,
      phase: hash2D(index, 7, seed) * Math.PI * 2,
      rank: hash2D(index, 8, seed)
    });
  }
  return areas.sort((a, b) => a.rank - b.rank);
}

function settlementDistance(area, x, y, padding) {
  const dx = x - area.x, dy = y - area.y;
  if (Math.abs(dx) + padding > area.hw || Math.abs(dy) + padding > area.hh) return Infinity;
  const u = (dx * area.cos - dy * area.sin) / area.rx;
  const v = (dx * area.sin + dy * area.cos) / area.ry;
  const theta = Math.atan2(v, u);
  const edge = .94 + Math.sin(theta * 3 + area.phase) * .24 + Math.cos(theta * 5 - area.phase) * .14;
  return Math.hypot(u * .82, (v - area.bend * u * u) * 1.52) / edge;
}

function makePropertyGrid(effect, W, H, step, seed) {
  const items = [];
  const level = effectLevel(effect.intensity);
  const radius = scenarioValue([0.13, 0.25, 0.50, 0.50], level);
  const opacity = scenarioValue([1, 0.90, 0.78, 0.66], level);
  const color = effect.color;
  const areas = settlementAreas(W, H, true, effect.level > 1 ? seed : undefined).slice(0, level < 1 ? 3 : 4);
  const originX = effect.level > 1 ? hash2D(0, 53, seed) * step : 0;
  const originY = effect.level > 1 ? hash2D(0, 79, seed) * step : 0;

  function addPass(offset, diamondRadius, passOpacity) {
    const size = step * diamondRadius / .44;
    const padding = step * (diamondRadius + .058);
    for (const [index, area] of areas.entries()) {
      const extent = Math.max(area.rx, area.ry) * 1.6;
      for (let y = Math.ceil((area.y - extent - originY) / step) * step + originY; y <= area.y + extent; y += step) {
        for (let col = Math.ceil((area.x - extent - originX) / step); (col + offset) * step + originX <= area.x + extent; col++) {
          const x = (col + offset) * step + originX;
          const distance = settlementDistance(area, x, y, padding);
          if (distance > 1) continue;
          items.push({ shape: effect.shape, x, y, size, w: size, h: size, color,
            opacity: passOpacity, motifStroke: step * .058 / size, order: (index + distance) / areas.length });
        }
      }
    }
  }

  addPass(0, radius, opacity);
  if (level > 2) addPass(.5, .5, opacity * (level - 2));
  return items;
}

function fieldCrosses(points, w, h, pitch, rot, stroke) {
  const cells = new Set();
  for (let row = Math.ceil(-h / (2 * pitch)); row * pitch <= h / 2; row++) {
    const y = row * pitch / h;
    for (let col = Math.ceil(-w / (2 * pitch)); col * pitch <= w / 2; col++) {
      const x = col * pitch / w;
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [ax, ay] = points[j], [bx, by] = points[i];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
      }
      if (inside) cells.add(`${col},${row}`);
    }
  }

  // I crocini adiacenti si toccano. Sul perimetro i bracci restano interi e separati.
  const round = value => Number(value.toFixed(3));
  const arm = (col, row) => pitch * (cells.has(`${col},${row}`) ? .501 : .37);
  const c = Math.cos(rot), s = Math.sin(rot);
  const padX = Math.abs(s) * stroke / 2, padY = Math.abs(c) * stroke / 2;
  const bounds = { x: { min: Infinity, max: -Infinity }, y: { min: Infinity, max: -Infinity } };
  const footprint = [];
  function segment(x1, y1, x2, y2, px, py) {
    const ax = x1 * c - y1 * s, bx = x2 * c - y2 * s;
    const ay = x1 * s + y1 * c, by = x2 * s + y2 * c;
    return {
      x: { min: Math.min(ax, bx) - px, max: Math.max(ax, bx) + px },
      y: { min: Math.min(ay, by) - py, max: Math.max(ay, by) + py }
    };
  }
  const grid = [...cells].map(cell => {
    const [col, row] = cell.split(',').map(Number);
    const cx = col * pitch, cy = row * pitch;
    const west = arm(col - 1, row), east = arm(col + 1, row);
    const north = arm(col, row - 1), south = arm(col, row + 1);
    const left = round(cx - west), right = round(cx + east);
    const top = round(cy - north), bottom = round(cy + south);
    const x = round(cx), y = round(cy);
    const horizontal = segment(left, y, right, y, padX, padY);
    const vertical = segment(x, top, x, bottom, padY, padX);
    const cross = {};
    for (const axis of ['x', 'y']) {
      cross[axis] = {
        min: Math.min(horizontal[axis].min, vertical[axis].min),
        max: Math.max(horizontal[axis].max, vertical[axis].max)
      };
      bounds[axis].min = Math.min(bounds[axis].min, cross[axis].min);
      bounds[axis].max = Math.max(bounds[axis].max, cross[axis].max);
    }
    // Sul bordo i due tratti lasciano liberi gli angoli del crocino.
    if (Math.min(west, east, north, south) < pitch / 2) footprint.push(horizontal, vertical);
    else footprint.push(cross);
    return `M${left} ${y}H${right}M${x} ${top}V${bottom}`;
  }).join('');
  return { grid, bounds, footprint };
}

function splitFieldGroups(fields, groupCount) {
  if (groupCount <= 1) return [fields];
  const xs = fields.map(field => field.x);
  const ys = fields.map(field => field.y);
  const axis = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys) ? 'x' : 'y';
  const ordered = [...fields].sort((a, b) => a[axis] - b[axis]);
  const leftCount = Math.floor(groupCount / 2);
  const split = Math.round(fields.length * leftCount / groupCount);
  return [
    ...splitFieldGroups(ordered.slice(0, split), leftCount),
    ...splitFieldGroups(ordered.slice(split), groupCount - leftCount)
  ];
}

function compactFieldParcels(fields, W, H, spacing, unit, grouping) {
  const innerGap = unit * (.00045 + .03355 * spacing ** 1.5);
  const groupGap = unit * .034;
  const strength = 1 - spacing;
  const groups = grouping === 'multiple' ? splitFieldGroups(fields, Math.round(fields.length / 3.5)) : [fields];
  const targets = new Map();
  const footprints = new Map(fields.map(field => {
    const crosses = field.field.footprint;
    return [field, {
      x: [...crosses].sort((a, b) => a.x.min - b.x.min),
      y: [...crosses].sort((a, b) => a.y.min - b.y.min)
    }];
  }));
  const ordered = groups.flatMap(group => {
    const center = groups.length === 1 ? { x: W / 2, y: H / 2 }
      : {
        x: group.reduce((sum, field) => sum + field.x, 0) / group.length,
        y: group.reduce((sum, field) => sum + field.y, 0) / group.length
      };
    for (const field of group) targets.set(field, center);
    return [...group].sort((a, b) =>
      Math.hypot(a.x - center.x, a.y - center.y) - Math.hypot(b.x - center.x, b.y - center.y));
  });
  // Controlla l'ingombro dei singoli crocini per lasciare libere le rientranze.
  function limitTravel(field, other, axis, across, direction, travel) {
    const along = direction * (other[axis] - field[axis]);
    const offset = other[across] - field[across];
    const leading = direction > 0 ? 'max' : 'min';
    const trailing = direction > 0 ? 'min' : 'max';
    const fixed = footprints.get(other)[across];
    for (const cross of footprints.get(field)[across]) {
      const start = cross[across].min - innerGap;
      const end = cross[across].max + innerGap;
      const front = direction * cross[axis][leading];
      for (const obstacle of fixed) {
        if (obstacle[across].min + offset >= end) break;
        if (obstacle[across].max + offset <= start) continue;
        const distance = along + direction * obstacle[axis][trailing] - front;
        if (distance >= 0) travel = Math.min(travel, Math.max(0, distance - innerGap));
      }
      if (travel === 0) break;
    }
    return travel;
  }

  function slide(field, axis, across, center, extent, maxTravel) {
    const bounds = field.field.bounds;
    const min = field[axis] + bounds[axis].min;
    const max = field[axis] + bounds[axis].max;
    const middle = (min + max) / 2;
    const direction = Math.sign(center - middle);
    let travel = Math.min(Math.abs(center - middle), direction > 0 ? extent - max : min, maxTravel);
    if (travel <= 0) return 0;
    for (const other of ordered) {
      if (other === field) continue;
      const sameGroup = targets.get(field) === targets.get(other);
      const gap = sameGroup ? innerGap : groupGap;
      const edge = other.field.bounds;
      if (field[across] + bounds[across].max + gap <= other[across] + edge[across].min ||
          other[across] + edge[across].max + gap <= field[across] + bounds[across].min) continue;
      const otherMin = other[axis] + edge[axis].min;
      const otherMax = other[axis] + edge[axis].max;
      if (sameGroup) {
        const beyondTravel = direction > 0 ? otherMin >= max + travel + gap : otherMax <= min - travel - gap;
        const behind = direction > 0 ? otherMax <= min : otherMin >= max;
        if (!beyondTravel && !behind) travel = limitTravel(field, other, axis, across, direction, travel);
        continue;
      }
      if (direction > 0 && otherMin >= max) {
        travel = Math.min(travel, otherMin - max - gap);
      } else if (direction < 0 && otherMax <= min) {
        travel = Math.min(travel, min - otherMax - gap);
      }
    }
    const movement = Math.max(0, travel) * strength;
    field[axis] += direction * movement;
    return movement;
  }
  const diagonal = Math.hypot(W, H);
  const step = groups.length === 1 ? Math.max(unit * .075, diagonal / 32)
    : Math.max(unit * .035, diagonal / 55);
  const reach = groups.length === 1 ? diagonal / 2 : Math.max(0, ...fields.map(field => {
    const center = targets.get(field);
    return Math.hypot(center.x - field.x, center.y - field.y);
  }));
  const passes = Math.ceil(reach / step) + 6;
  for (let pass = 0; pass < passes; pass++) {
    let moved = 0;
    for (const field of ordered) {
      const { x, y } = targets.get(field);
      // Alterna gli assi per avvicinare i campi al centro di ogni gruppo senza allinearli.
      const { bounds } = field.field;
      const dx = Math.abs(x - field.x - (bounds.x.min + bounds.x.max) / 2);
      const dy = Math.abs(y - field.y - (bounds.y.min + bounds.y.max) / 2);
      const fraction = Math.min(1, step / Math.hypot(dx, dy));
      if (pass % 2 === 0) {
        moved += slide(field, 'x', 'y', x, W, dx * fraction);
        moved += slide(field, 'y', 'x', y, H, dy * fraction);
      } else {
        moved += slide(field, 'y', 'x', y, H, dy * fraction);
        moved += slide(field, 'x', 'y', x, W, dx * fraction);
      }
    }
    if (moved < .001) break;
  }
}

function makeFieldParcels(effect, W, H, baseUnit, rng) {
  const unit = Math.min(W, H);
  const target = 8 + Math.round(effect.intensity * .115);
  const fields = [];
  const pitch = baseUnit * .92;
  const spacing = (effect.fieldSpacing ?? 25) / 100;
  // Parti dalla disposizione a distanza 100 e avvicina le stesse parcelle.
  const gap = unit * .034;
  const maxAttempts = target * 80;
  const stroke = Math.max(.55, pitch * .138);
  for (let attempt = 0; fields.length < target && attempt < maxAttempts; attempt++) {
    const { ratio, points } = STUDIO_FIELD_OUTLINES[Math.floor(rng() * STUDIO_FIELD_OUTLINES.length)];
    const size = unit * (.095 + rng() * .117) * Math.max(.54, 1 - attempt / (target * 76));
    const w = size * Math.sqrt(ratio), h = size / Math.sqrt(ratio);
    const rot = (rng() - .5) * 1.15;
    const c = Math.abs(Math.cos(rot)), v = Math.abs(Math.sin(rot));
    const padding = pitch * .45 * (c + v);
    const hw = (w * c + h * v) / 2 + padding;
    const hh = (w * v + h * c) / 2 + padding;
    if ((hw + gap) * 2 >= W || (hh + gap) * 2 >= H) continue;
    const x = hw + gap + (W - 2 * (hw + gap)) * rng();
    const y = hh + gap + (H - 2 * (hh + gap)) * rng();
    if (fields.some(field => Math.abs(x - field.x) < hw + field.hw + gap &&
      Math.abs(y - field.y) < hh + field.hh + gap)) continue;

    const { grid, bounds, footprint } = fieldCrosses(points, w, h, pitch, rot, stroke);
    if (!grid) continue;
    fields.push({ shape: effect.shape, color: effect.color, x, y, hw, hh, rot,
      size, order: y / H, rank: rng(),
      field: { grid, bounds, footprint, mesh: new Path2D(grid), stroke } });
  }
  if (spacing < 1) compactFieldParcels(fields, W, H, spacing, unit, effect.fieldGrouping);
  for (const item of fields) item.order = item.y / H;
  const count = Math.round(fields.length * effect.brownfield / 100);
  for (const item of [...fields].sort((a, b) => a.rank - b.rank).slice(0, count)) {
    item.color = STUDIO_EFFECT_COLORS.brownfield;
  }
  return fields;
}

function makeCommunity(effect, W, H, unit, anchor, rng) {
  const level = effectLevel(effect.intensity);
  const count = Math.round(scenarioValue([140, 170, 230, 320], level));
  const worried = scenarioValue([0, .18, .45, .92], level);
  const amplitude = scenarioValue([0, .35, .55, .94], level);
  const phase = rng() * Math.PI * 2;
  const cx = clamp(anchor.x, .37, .63), cy = clamp(anchor.y, .34, .66);
  const minDistanceSquared = (unit * 1.15) ** 2;
  const items = [];
  while (items.length < count) {
    let x, y, radius;
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = rng() * Math.PI * 2;
      const edge = .89 + .12 * Math.sin(angle * 3 + phase) + .08 * Math.cos(angle * 5);
      radius = edge * rng() ** .57;
      const dx = Math.cos(angle) * radius * .32;
      x = (cx + dx) * W;
      y = (cy + Math.sin(angle) * radius * .28 + dx * .08) * H;
      if (items.every(item => (x - item.x) ** 2 + (y - item.y) ** 2 >= minDistanceSquared)) break;
    }
    items.push({
      shape: effect.shape, color: effect.color, size: unit * (.72 + rng() * .25),
      x, y, rot: rng() * Math.PI * 2,
      spike: amplitude * smoothMotion((worried - rng()) / .16),
      order: clamp(radius, 0, 1)
    });
  }
  return items;
}

const COMMUNITY_ANGLES = Array.from({ length: 70 }, (_, i) => {
  const turn = i / 70;
  const point = n => 1 - Math.abs((turn * n % 1) * 2 - 1);
  return { x: Math.cos(turn * Math.PI * 2), y: Math.sin(turn * Math.PI * 2), five: point(5), seven: point(7) };
});

function communityOutline(size, spike) {
  const many = smoothMotion((spike - .6) / .4);
  return COMMUNITY_ANGLES.map(({ x, y, five, seven }) => {
    const star = five + (seven - five) * many;
    const radius = size * .5 * (1 + spike * (.82 + .5 * star * star - 1));
    return [x * radius, y * radius];
  });
}

function heatField(effect, W, H, origin, extent, seed, rng) {
  const cx = origin.x * W, cy = origin.y * H;
  const angle = rng() * Math.PI * 2;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const level = clamp(effect.intensity / 200, 0, 1);
  const lobes = [
    // Il primo lobo parte quasi da zero: lo slider fa crescere le geometrie gradualmente.
    [-.24, .01, .69, .50, 1.00, -.08],
    [.35, -.27, .61, .47, .83, .06],
    [.69, .32, .48, .34, .70, .31],
    [-.54, .49, .43, .32, .61, .48],
    [.30, .65, .35, .29, .51, .65]
  ].map(([x, y, w, h, strength, starts], index) => {
    const spread = smoothMotion((level - starts) / .40);
    return {
      x: x * (.72 + level * .28) + (rng() - .5) * .20,
      y: y * (.72 + level * .28) + (rng() - .5) * .20,
      w: w * (.34 + .58 * spread), h: h * (.30 + .55 * spread),
      strength: strength * spread, delay: .16 * hash2D(index, 43, seed)
    };
  }).filter(lobe => lobe.strength > 0);

  // Restituisce il calore grezzo (prima della grana), il ritardo di comparsa e la grana.
  return (x, y) => {
    const dx = (x - cx) / extent, dy = (y - cy) / extent;
    const u = dx * cos - dy * sin, v = dx * sin + dy * cos;
    const warpU = u + (fbm2D(u * 3.2 + 8, v * 3.2, seed) - 0.5) * 0.55;
    const warpV = v + (fbm2D(u * 3.2, v * 3.2 + 7, seed + 31) - 0.5) * 0.5;
    const grain = fbm2D(u * 7.2 + 4, v * 7.2 + 9, seed + 17);
    let heat = 0, delay = 0;
    for (const lobe of lobes) {
      const warmth = heatPocketValue(warpU, warpV, lobe);
      if (warmth > heat) {
        heat = warmth;
        delay = lobe.delay;
      }
    }
    return { heat, delay, grain };
  };
}

function heatMerging(effect) {
  return effect.mergeDots ? smoothMotion((effect.intensity / 100 - 0.32) / 0.68) : 0;
}

function makeHeatPattern(effect, W, H, origin, step, extent, seed, rng) {
  const items = [];
  const cx = origin.x * W, cy = origin.y * H;
  const field = heatField(effect, W, H, origin, extent, seed, rng);
  const merging = heatMerging(effect);
  const span = extent * 1.55;
  const minCol = Math.floor((cx - span) / step), maxCol = Math.ceil((cx + span) / step);
  const minRow = Math.floor((cy - span) / step), maxRow = Math.ceil((cy + span) / step);

  for (const offset of [0, 0.5]) {
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        const x = (col + offset) * step, y = (row + offset) * step;
        let { heat, delay, grain } = field(x, y);
        if (heat <= 0.03) continue;
        heat = clamp(heat + (grain - 0.5) * 0.23, 0, 1);
        if (offset && heat < 0.56) continue;
        if (heat < 0.24 && hash2D(col, row, seed + 41) > heat * 4) continue;

        const fringe = smoothMotion(heat / .55);
        const core = smoothMotion(heat / .93) ** 1.25;
        const diameter = (.23 + .66 * core + merging * core * grain * .42) * fringe;
        const size = step * diameter * (offset ? 0.40 : 1) / (2 * HALFTONE_RADIUS_RATIO);
        if (size < 0.42) continue;
        items.push({ shape: effect.shape, x, y, size, w: size, h: size, color: effect.color,
          order: clamp((1 - heat) * .79 + delay + (grain - .5) * .19, 0, 1) });
      }
    }
  }
  return items;
}

// Rumore: tratteggio di linee dritte e parallele sullo stesso campo del calore.
// Dove il campo è forte le linee si ingrossano, come i pallini. A scelta, onde ferme
// (concentriche o parallele) ingrossano le linee a fasce.
// Fattore di spessore delle onde del rumore: 1 senza onde, altrimenti fasce sottili e spesse.
function noiseWave(kind, cx, cy, extent, seed) {
  if (kind !== 'concentric' && kind !== 'parallel') return () => 1;
  const bands = 5;
  const tilt = Math.PI * .11;
  const ax = Math.cos(tilt), ay = Math.sin(tilt);
  const origin = noise2D(0, 0, seed + 9);
  return (x, y) => {
    const u = (x - cx) / extent, v = (y - cy) / extent;
    const irregular = noise2D(u * 2.6 + 3, v * 2.6 + 5, seed + 9) - origin;
    const position = kind === 'concentric'
      ? Math.hypot(u, v) + .18 * irregular * smoothMotion(Math.hypot(u, v) / .2)
      : u * ax + v * ay + .22 * irregular;
    const crest = smoothMotion((Math.sin(position * Math.PI * 2 * bands) + .75) / 1.6);
    return .4 + 1.05 * crest;
  };
}

function makeNoiseHatch(effect, W, H, origin, gap, extent, seed, rng) {
  const lines = [];
  const cx = origin.x * W, cy = origin.y * H;
  const field = heatField(effect, W, H, origin, extent, seed, rng);
  const wave = noiseWave(effect.waves, cx, cy, extent, seed);
  const angle = -Math.PI / 3;
  const dx = Math.cos(angle), dy = Math.sin(angle);
  const nx = -dy, ny = dx;
  const span = extent * 1.55;
  const step = gap * .9;
  const rows = Math.ceil(span / gap);

  for (let row = -rows; row <= rows; row++) {
    const ox = cx + nx * row * gap, oy = cy + ny * row * gap;
    let stops = [];
    const flush = () => {
      if (stops.length >= 2) {
        const first = stops[0], last = stops.at(-1);
        const length = last.along - first.along;
        lines.push({
          x1: ox + dx * first.along, y1: oy + dy * first.along,
          x2: ox + dx * last.along, y2: oy + dy * last.along,
          color: effect.color, strokeWidth: gap * Math.max(...stops.map(stop => stop.width)), opacity: 1,
          order: Math.min(...stops.map(stop => stop.order)),
          hatch: { gap, stops: stops.map(({ along, width, order }) => ({ t: (along - first.along) / length, width, order })) }
        });
      }
      stops = [];
    };
    for (let along = -span; along <= span; along += step) {
      let { heat, delay, grain } = field(ox + dx * along, oy + dy * along);
      if (heat <= 0.03) { flush(); continue; }
      heat = clamp(heat + (grain - 0.5) * 0.23, 0, 1);
      const fringe = smoothMotion(heat / .55);
      const core = smoothMotion(heat / .93) ** 1.25;
      const width = (.12 + .5 * core) * fringe * wave(ox + dx * along, oy + dy * along);
      stops.push({ along, width, order: clamp((1 - heat) * .79 + delay + (grain - .5) * .19, 0, 1) });
    }
    flush();
  }
  return lines;
}

function heatPocketValue(u, v, pocket) {
  const d = ((u - pocket.x) / pocket.w) ** 2 + ((v - pocket.y) / pocket.h) ** 2;
  return (1 - d) * pocket.strength;
}

function getClusterCenters(rng, count, spread, focal) {
  const phase = rng() * Math.PI * 2;
  return Array.from({ length: count }, (_, i) => {
    const angle = phase + i * Math.PI * 2 / count;
    const jitter = (rng() - 0.5) * 0.09;
    const reflect = value => value < 0.018 ? 0.036 - value : value > 0.982 ? 1.964 - value : value;
    const distance = (spread + jitter) * 1.42;
    return { x: reflect(focal.x + Math.cos(angle) * distance), y: reflect(focal.y + Math.sin(angle) * distance) };
  });
}

/* ======================================================================
   5. SPATIAL GENERATORS (12 DISTINCT ALGORITHMIC LOGICS)
   ====================================================================== */

function getEffectColor(effect) {
  return effect.shape === 'house-outline' ? STUDIO_EFFECT_COLORS.bills : effect.color;
}


function generateEffectLayer(effect, W, H, effectIndex) {
  const items = [];
  const lines = [];
  const strength = (effect.intensity ?? 60) / 100;
  if (!effect.active || (strength === 0 && effect.logic !== 'settlements')) {
    return { items, lines };
  }

  // Per i pallini, la distribuzione di base è indipendente dal cursore.
  const intensity = effect.maxDots ? 0.55 : strength;
  const dotCapacity = (effect.maxDots ?? 0) * 2;
  const subSeed = (state.variation * 31 + (effectIndex + 1) * 7919) >>> 0;
  const rng = createRNG(subSeed);
  const minDim = Math.min(W, H);
  const baseUnit = (minDim / 90) * state.categoryScales[effect.category];
  const logic = effect.logic;
  const color = getEffectColor(effect);
  const freeAnchor = getFreeAnchor(effectIndex);
  const focalPoint = (spread = 0.14) => ({
    x: clamp(freeAnchor.x + (rng() - 0.5) * spread, 0.018, 0.982),
    y: clamp(freeAnchor.y + (rng() - 0.5) * spread, 0.018, 0.982)
  });

  // ------------------------------------------------------------------
  // 1. URBAN-BLOCKS (clustered vertical bars)
  // ------------------------------------------------------------------
  if (logic === 'cluster-scatter') {
    const origin = focalPoint(.30);
    const radius = minDim * .36;
    const cx = clamp(origin.x * W, radius * .57, W - radius * .57);
    const cy = clamp(origin.y * H, radius * .57, H - radius * .57);
    const angle = rng() * Math.PI * 2;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let i = 0; items.length < dotCapacity && i < dotCapacity * 30; i++) {
      const u = (rng() - .5) * 2.4, v = (rng() - .5) * 2;
      const irregular = (fbm2D(u * 3.2, v * 3.2, subSeed) - .5) * .55;
      const distance = Math.hypot(u * .77, (v - .29 * Math.sin(u * 3)) * 1.43) + irregular;
      if (distance > 1 || rng() > .83 - Math.max(0, distance) * .45) continue;
      const x = cx + radius * (u * cos - v * sin);
      const y = cy + radius * (u * sin + v * cos);
      if (x < baseUnit || y < baseUnit || x > W - baseUnit || y > H - baseUnit) continue;
      if (items.some(dot => Math.hypot(x - dot.x, y - dot.y) < baseUnit * 1.04)) continue;
      items.push({ shape: effect.shape, x, y, color, order: clamp(distance, 0, 1) });
    }
  }
  else if (logic === 'water-traces') {
    // I corsi d'acqua attraversano il foglio e proseguono oltre i bordi.
    const courses = effect.courses ?? makeRiverCourses(effect.rivers ?? 2, (effect.meander ?? 50) / 100,
      createRNG(subSeed ^ Math.imul((effect.courseSeed ?? 0) + 1, 2654435761)));
    const pitch = baseUnit * 0.42;
    const width = Math.max(minDim * (.007 + .012 * ((effect.riverWidth ?? 50) / 50) ** 1.6), pitch * 1.2);
    const offsetX = effect.level > 1 ? (freeAnchor.x - .5) * .48 : 0;
    const offsetY = effect.level > 1 ? (freeAnchor.y - .5) * .48 : 0;
    for (const [trace, course] of courses.entries()) {
      const bankSeed = subSeed + trace * 281;
      const phase = rng() * Math.PI * 2;
      const nodes = course.map(([x, y]) => ({
        x: (x - 0.5) * W,
        y: (y - 0.5) * H
      }));
      const upper = [];
      const lower = [];
      for (let i = 0; i < nodes.length - 1; i++) {
        const a = nodes[i], b = nodes[i + 1];
        const before = nodes[i - 1] ?? a;
        const after = nodes[i + 2] ?? b;
        const c1 = { x: a.x + (b.x - before.x) / 6, y: a.y + (b.y - before.y) / 6 };
        const c2 = { x: b.x - (after.x - a.x) / 6, y: b.y - (after.y - a.y) / 6 };
        const steps = Math.max(3, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (pitch * 0.7)));
        for (let j = 0; j < steps + (i === nodes.length - 2 ? 1 : 0); j++) {
          const t = j / steps;
          const point = cubicBezier(a, c1, c2, b, t);
          const tangent = cubicBezierTangent(a, c1, c2, b, t);
          const length = Math.hypot(tangent.x, tangent.y);
          const normalX = -tangent.y / length;
          const normalY = tangent.x / length;
          const progress = (i + t) / (nodes.length - 1);
          const meander = Math.sin(progress * 23 + phase) * width * .23
            + Math.sin(progress * 43 + phase) * width * .08;
          const taper = Math.min(1, progress * 9, (1 - progress) * 9);
          const left = meander - width * taper * (.46 + noise2D(progress * 8, 3, bankSeed) * .095);
          const right = meander + width * taper * (.46 + noise2D(progress * 8, 7, bankSeed) * .095);
          upper.push({ x: point.x + normalX * left, y: point.y + normalY * left });
          lower.push({ x: point.x + normalX * right, y: point.y + normalY * right });
        }
      }
      const ribbon = createAquiferRibbon(upper, lower, pitch, W, H);
      items.push({
        shape: effect.shape, x: (.5 + offsetX) * W, y: (.5 + offsetY) * H, color, size: width,
        order: trace * 0.26, ribbon
      });
    }
  }
  else if (logic === 'community-scatter') {
    return { items: makeCommunity(effect, W, H, baseUnit, freeAnchor, rng), lines };
  }
  else if (logic === 'field-parcels') {
    return { items: makeFieldParcels(effect, W, H, baseUnit, rng), lines };
  }
  else if (logic === 'flora-scatter') {
    const focal = freeAnchor;
    const spacing = baseUnit;
    for (let attempt = 0; items.length < dotCapacity && attempt < dotCapacity * 32; attempt++) {
      const margin = 0.004;
      const nx = margin + rng() * (1 - margin * 2);
      const ny = margin + rng() * (1 - margin * 2);
      const distance = Math.hypot(nx - focal.x, ny - focal.y);
      const radial = clamp(distance / 0.51, 0, 1);
      const grain = fbm2D(nx * 7, ny * 7, subSeed);
      if (rng() > (0.12 + radial ** 1.35 * 0.88) * (0.25 + grain * 0.75)) continue;
      const x = nx * W;
      const y = ny * H;
      if (items.some(dot => Math.hypot(x - dot.x, y - dot.y) < spacing)) continue;
      items.push({
        shape: effect.shape, x, y, color, order: radial,
        size: baseUnit, w: baseUnit, h: baseUnit, rot: 0
      });
    }
  }
  else if (logic === 'branching-pylons') {
    const paths = [
      [[0.189, 0.675, false], [0.191, 0.637], [0.194, 0.593], [0.196, 0.564],
        [0.200, 0.524], [0.205, 0.487], [0.209, 0.448], [0.209, 0.410],
        [0.203, 0.377], [0.200, 0.341], [0.228, 0.319], [0.255, 0.299],
        [0.279, 0.279], [0.298, 0.264]],
      [[0.298, 0.264], [0.306, 0.268], [0.320, 0.278], [0.349, 0.301],
        [0.383, 0.331], [0.414, 0.362], [0.441, 0.394], [0.469, 0.425],
        [0.587, 0.539, false], [0.634, 0.608, false], [0.788, 0.696, false],
        [0.811, 0.727, false], [0.862, 0.846, false], [0.907, 0.900, false]]
    ];
    const extraLevel = effect.level > 1;
    const scale = Math.min(W / 0.78, H / 0.69) * (extraLevel ? 1.46 : 1.85);
    // Mantiene visibili la dorsale sinistra e il raccordo superiore.
    const anchor = {
      x: Math.max(W / 2, (0.55 - 0.189) * scale + W * 0.045) + (extraLevel ? W * freeAnchor.x * .27 : 0),
      y: Math.max(H / 2, (0.58 - 0.264) * scale + H * 0.045) + (extraLevel ? H * freeAnchor.y * .20 : 0)
    };
    const nodeSize = baseUnit * 2.65;
    const strokeWidth = Math.max(1.5, baseUnit * 0.57);
    const edges = [];
    const junction = { x: (0.298 - 0.55) * scale + anchor.x,
      y: (0.264 - 0.58) * scale + anchor.y, order: 0.1 };

    function addEdge(a, b) {
      edges.push({ a, b });
      lines.push({
        x1: a.x, y1: a.y, x2: b.x, y2: b.y,
        color, strokeWidth, opacity: 1, order: Math.max(a.order, b.order),
        motionSpan: [a.order, b.order]
      });
    }

    function addNode(point) {
      items.push({
        shape: effect.shape, x: point.x, y: point.y, size: nodeSize,
        w: nodeSize, h: nodeSize, rot: 0, color, order: point.order
      });
    }

    const roots = [];
    for (const [index, path] of paths.entries()) {
      const nodes = path.map(([u, v, marked = true], i) => {
        if (index === 0 ? i === path.length - 1 : i === 0) return junction;
        const point = {
          x: (u - 0.55) * scale + anchor.x,
          y: (v - 0.58) * scale + anchor.y,
          order: 0.12 + (index === 0 ? path.length - 1 - i : i) / path.length * 0.38
        };
        if (marked) {
          addNode(point);
          roots.push(point);
        }
        return point;
      });
      for (let i = 1; i < nodes.length; i++) addEdge(nodes[i - 1], nodes[i]);
    }
    addNode(junction);

    const target = Math.min(8, 1 + Math.floor(intensity * 3.5));
    const usedRoots = new Set();
    for (let attempt = 0; attempt < target * 24 && usedRoots.size < target; attempt++) {
      const root = roots[Math.floor(rng() * roots.length)];
      if (usedRoots.has(root)) continue;
      const angle = rng() * Math.PI * 2;
      const length = scale * (0.035 + rng() * 0.12);
      const tip = {
        x: root.x + Math.cos(angle) * length,
        y: root.y + Math.sin(angle) * length,
        order: 0.57 + rng() * 0.37
      };
      if (edges.some(({ a, b }) => segmentsCross(root, tip, a, b))) continue;
      if (items.some(node => Math.hypot(tip.x - node.x, tip.y - node.y) < nodeSize * 2)) continue;
      addEdge(root, tip);
      addNode(tip);
      usedRoots.add(root);
    }

    // Alla massima intensità anche le nuove diramazioni possono fare da innesto.
    const extra = Math.round(14 * Math.max(0, intensity - 1) ** 1.25);
    const inset = nodeSize * 0.65;
    const inside = point => point.x >= inset && point.x <= W - inset && point.y >= inset && point.y <= H - inset;
    const candidates = edges.flatMap(({ b }) => inside(b) ? [b] : []);
    for (let attempt = 0, created = 0; candidates.length && created < extra && attempt < extra * 90; attempt++) {
      const root = candidates[Math.floor(rng() * candidates.length)];
      const angle = rng() * Math.PI * 2;
      const length = nodeSize * 1.8 + minDim * (0.025 + rng() * 0.095);
      const tip = { x: root.x + Math.cos(angle) * length, y: root.y + Math.sin(angle) * length,
        order: Math.min(0.99, Math.max(root.order, 0.56) + 0.05 + rng() * 0.14) };
      if (!inside(tip) || edges.some(({ a, b }) => segmentsCross(root, tip, a, b))) continue;
      if (items.some(node => Math.hypot(tip.x - node.x, tip.y - node.y) < nodeSize * 1.48)) continue;
      addEdge(root, tip);
      addNode(tip);
      candidates.push(tip);
      created++;
    }
  }
  else if (logic === 'settlements') {
    const areas = settlementAreas(W, H, false, effect.level > 1 ? subSeed : undefined);
    const step = baseUnit * 1.28;
    for (const [village, area] of areas.entries()) {
      const extent = Math.max(area.rx, area.ry) * 1.6;
      const cells = Math.ceil(extent / step);
      for (let row = -cells; row <= cells; row++) {
        for (let col = -cells; col <= cells; col++) {
          const x = area.x + (col + (rng() - .5) * .23) * step;
          const y = area.y + (row + (rng() - .5) * .30) * step;
          const w = baseUnit * (.64 + rng() * .59);
          const h = baseUnit * (.55 + rng() * .66);
          const distance = settlementDistance(area, x, y, Math.hypot(w, h) * .60);
          if (distance > 1 || rng() > .98 - distance * .39) continue;
          const house = Math.floor(rng() * HOUSE_FOOTPRINTS.length);
          const rot = area.angle + (rng() < .22 ? Math.PI / 2 : 0);
          if (hash2D(col + village * 101, row, subSeed) < .30 * strength) continue;
          items.push({
            shape: effect.shape, house, x, y, w, h, size: Math.max(w, h), rot, color,
            order: (village + distance) / areas.length
          });
        }
      }
    }
  }
  else if (logic === 'emission-scatter') {
    const cell = Math.max(4, baseUnit * 1.16);
    const side = cell * 0.74;
    const firstX = cell * (0.4 + rng() * 0.25);
    const firstY = cell * (0.4 + rng() * 0.25);
    const range = minDim * (0.055 + intensity * 0.11);
    const sources = getClusterCenters(rng, 5, 0.13 + intensity * 0.12, focalPoint(0.12)).map(center => ({
      ...center, rx: range / W * (0.75 + rng() * 0.68), ry: range / H * (0.72 + rng() * 0.77),
      weight: 0.62 + rng() * 0.38
    }));
    const left = Math.min(...sources.map(source => (source.x - source.rx * 4) * W));
    const right = Math.max(...sources.map(source => (source.x + source.rx * 4) * W));
    const top = Math.min(...sources.map(source => (source.y - source.ry * 4) * H));
    const bottom = Math.max(...sources.map(source => (source.y + source.ry * 4) * H));
    const startCol = Math.floor((left - firstX) / cell);
    const startRow = Math.floor((top - firstY) / cell);
    const occupied = new Map();

    // La probabilità cala gradualmente attorno a ogni sorgente; una trama
    // irregolare lascia vuoti anche nelle zone con più quadratini.
    for (let row = startRow; firstY + row * cell < bottom; row++) {
      for (let col = startCol; firstX + col * cell < right; col++) {
        const px = firstX + col * cell;
        const py = firstY + row * cell;
        const nx = px / W;
        const ny = py / H;
        let density = 0;
        for (const source of sources) {
          const distance = ((nx - source.x) / source.rx) ** 2 + ((ny - source.y) / source.ry) ** 2;
          density = Math.max(density, source.weight / (1 + distance ** 2.4));
        }
        const chance = hash2D(col, row, subSeed + 37);
        const weight = density ** 1.18 * (0.52 + intensity * 0.98);
        if (chance >= Math.min(0.56, weight * 1.08)) continue;
        const grain = fbm2D(nx * 26, ny * 30, subSeed);
        if (chance >= weight * (0.15 + 0.93 * grain ** 1.25)) continue;
        const item = {
          shape: 'square', x: px, y: py, size: side, w: side, h: side, color,
          order: clamp(ny * 0.72 + nx * 0.22, 0, 1)
        };
        items.push(item);
        occupied.set(`${col},${row}`, item);
        const neighbor = occupied.get(`${col - 1},${row}`) ?? occupied.get(`${col},${row - 1}`);
        if (neighbor && hash2D(col, row, subSeed + 59) < 0.48) {
          for (const square of [item, neighbor]) square.size = square.w = square.h = cell;
        }
      }
    }
  }
  else if (logic === 'property-grid') {
    return { items: makePropertyGrid(effect, W, H, baseUnit * 2.24, subSeed), lines };
  }
  else if (logic === 'heat-island') {
    const focal = focalPoint(.10);
    const inset = minDim * .20;
    const origin = {
      x: clamp(focal.x, inset / W, 1 - inset / W),
      y: clamp(focal.y, inset / H, 1 - inset / H)
    };
    const extent = minDim * .65;
    return { items: makeHeatPattern(effect, W, H, origin, baseUnit * 1.10, extent, subSeed, rng), lines };
  }
  else if (logic === 'diagonal-bands') {
    const focal = focalPoint(.10);
    const inset = minDim * .20;
    const origin = {
      x: clamp(focal.x, inset / W, 1 - inset / W),
      y: clamp(focal.y, inset / H, 1 - inset / H)
    };
    return { items, lines: makeNoiseHatch(effect, W, H, origin, Math.max(2.5, baseUnit * .54), minDim * .66, subSeed, rng) };
  }

  if (effect.maxDots) {
    const count = Math.min(items.length, Math.round(effect.maxDots * strength));
    const size = baseUnit * (effect.shape === 'job-circle' ? 1.23 : 1);
    const ranked = items.map((item, index) => ({
      item, rank: Math.floor(index / effect.maxDots) + hash2D(index, 0, subSeed)
    }));
    ranked.sort((a, b) => a.rank - b.rank);
    const dots = ranked.slice(0, count).map(({ item }) => ({ ...item, size }));
    return { items: dots, lines };
  }

  return { items, lines };
}

function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const tt = t * t, uu = u * u;
  const uuu = uu * u, ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y
  };
}

function cubicBezierTangent(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y)
  };
}

function segmentsCross(a, b, c, d) {
  if (a === c || a === d) {
    const other = a === c ? d : c;
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    const otherAngle = Math.atan2(other.y - a.y, other.x - a.x);
    return Math.cos(angle - otherAngle) > 0.91;
  }
  const turn = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)) <= Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) &&
    Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)) <= Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) &&
    turn(a, b, c) * turn(a, b, d) <= 0 && turn(c, d, a) * turn(c, d, b) <= 0;
}

function pointOnEdge(edge, rng, W, H) {
  const p = 0.08 + rng() * 0.84;
  if (edge === 0) return { x: p * W, y: 0.03 * H };
  if (edge === 1) return { x: 0.97 * W, y: p * H };
  if (edge === 2) return { x: p * W, y: 0.97 * H };
  return { x: 0.03 * W, y: p * H };
}

/* ======================================================================
   6. REBUILD ALL GEOMETRY LAYERS
   ====================================================================== */

function getPointBounds(points) {
  return {
    left: Math.min(...points.map(point => point.x)),
    right: Math.max(...points.map(point => point.x)),
    top: Math.min(...points.map(point => point.y)),
    bottom: Math.max(...points.map(point => point.y))
  };
}

function makeRiverCourses(count, meander, random) {
  const baseAngle = random() * Math.PI * 2;
  const amplitude = .03 + meander * .2;
  return Array.from({ length: count }, (_, index) => {
    const angle = baseAngle + (random() - .5) * .3;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const center = ((index + .5) / count - .5) * .78 + (random() - .5) * .3 / count;
    const waves = [1, 2, 3].map(order => ({
      frequency: (2 + random() * 3) * order, phase: random() * Math.PI * 2, weight: 1 / order
    }));
    const nodes = 14;
    let drift = 0;
    return Array.from({ length: nodes + 1 }, (_, i) => {
      const along = -.95 + 1.9 * i / nodes;
      drift += (random() - .5) * amplitude * .45;
      const bend = waves.reduce((sum, wave) => sum + Math.sin(along * wave.frequency + wave.phase) * wave.weight, 0) / 1.83;
      const offset = center + amplitude * bend + drift;
      return [.5 + dx * along - dy * offset, .5 + dy * along + dx * offset];
    });
  });
}

// Parte della striscia orizzontale di un mattoncino che cade dentro il corso d'acqua.
function ribbonRowSpans(edges, y) {
  const crossings = [];
  for (const [a, b] of edges) {
    if ((a.y > y) !== (b.y > y)) crossings.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y));
  }
  crossings.sort((p, q) => p - q);
  const spans = [];
  for (let i = 0; i + 1 < crossings.length; i += 2) spans.push([crossings[i], crossings[i + 1]]);
  return spans;
}

function createAquiferRibbon(upper, lower, pitch, W, H) {
  const points = upper.concat(lower.slice().reverse());
  const bounds = getPointBounds(points);
  const f = value => Number(value.toFixed(2));
  const centers = upper.map((u, i) => ({ x: (u.x + lower[i].x) / 2, y: (u.y + lower[i].y) / 2 }));
  const distances = [0];
  let first = Infinity, last = -Infinity;
  for (const [i, point] of centers.entries()) {
    if (i) distances.push(distances[i - 1] + Math.hypot(point.x - centers[i - 1].x, point.y - centers[i - 1].y));
    if (Math.abs(point.x) <= W / 2 && Math.abs(point.y) <= H / 2) {
      first = Math.min(first, distances[i]);
      last = distances[i];
    }
  }
  if (last <= first) {
    first = 0;
    last = distances.at(-1);
  }
  function nearestCenter(x, y) {
    let nearest = 0, minimum = Infinity;
    for (const [i, point] of centers.entries()) {
      const squared = (point.x - x) ** 2 + (point.y - y) ** 2;
      if (squared < minimum) {
        minimum = squared;
        nearest = i;
      }
    }
    return nearest;
  }
  const reachAt = (x, y) => clamp((distances[nearestCenter(x, y)] - first) / (last - first), 0, 1);
  const block = pitch * 5.1;
  const strips = [];
  const edges = points.map((point, i) => [point, points[(i + 1) % points.length]]);
  const height = pitch * 0.72;
  for (let row = Math.floor(bounds.top / pitch); row * pitch < bounds.bottom; row++) {
    const shift = ((row % 2 + 2) % 2) * block * 0.5;
    const y = row * pitch;
    const rowEdges = edges.filter(([a, b]) => Math.max(a.y, b.y) >= y && Math.min(a.y, b.y) <= y + height);
    if (!rowEdges.length) continue;
    const left = Math.min(...rowEdges.map(([a, b]) => Math.min(a.x, b.x)));
    const right = Math.max(...rowEdges.map(([a, b]) => Math.max(a.x, b.x)));
    // Niente maschera: i mattoncini vengono tagliati sul bordo del fiume con una piccola
    // sporgenza casuale, così il bordo è appena frastagliato ma la forma resta pulita.
    const spans = ribbonRowSpans(rowEdges, y + height / 2);
    for (let col = Math.floor((left - shift) / block); col * block + shift < right; col++) {
      const brickX = col * block + shift;
      const brickWidth = block * 0.88;
      for (const [from, to] of spans) {
        const outLeft = (hash2D(row, col, 11) - .35) * pitch * .9;
        const outRight = (hash2D(row, col, 23) - .35) * pitch * .9;
        const x = Math.max(brickX, from - outLeft);
        const width = Math.min(brickX + brickWidth, to + outRight) - x;
        if (width < pitch * .6) continue;
        strips.push({
          reach: reachAt(x + width / 2, y + height / 2), x, y, width, height,
          d: `M${f(x)} ${f(y)}H${f(x + width)}V${f(y + height)}H${f(x)}Z`
        });
      }
    }
  }
  return { strips };
}


function effectType(effect) {
  return effect.type ?? effect.id;
}

function plotterGlitchProgress(progress, delay) {
  const noise = Math.sin(delay * 12.9898 + 78.233) * 43758.5453;
  const windowSize = 0.07 + (noise - Math.floor(noise)) * 0.17;
  return Math.max(0, Math.min(1, (progress * (1 + windowSize) - delay) / windowSize));
}

function smoothMotion(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function pylonImpulse(rank, time) {
  const pulse = 0.5 + 0.5 * Math.sin((rank * 2.8 - time * 0.60) * Math.PI * 2);
  return smoothMotion((pulse - 0.55) / 0.45) * 0.82;
}

function emissionVisibility(item, level, time) {
  const clock = time * 0.12;
  const frame = Math.floor(clock);
  const blend = smoothMotion(clock - frame);
  const seed = state.variation;

  function cloudAt(moment) {
    const coarse = hash2D(moment, 0, seed) * 97;
    const detail = hash2D(moment, 1, seed) * 53;
    return 0.7 * noise2D(item.cloudX + coarse, item.cloudY + coarse, seed)
      + 0.3 * noise2D(item.cloudX * 2.3 + detail, item.cloudY * 2.3 + detail, seed);
  }

  // Il retino resta fermo mentre due campi di densità si scambiano.
  const contrast = Math.hypot(blend, 1 - blend);
  const density = 0.5 + (cloudAt(frame) * (1 - blend) + cloudAt(frame + 1) * blend - 0.5) / contrast;
  const threshold = 0.51 + 0.07 * (1 - level / 3);
  const coverage = 0.9 * smoothMotion((density - threshold + 0.02) / 0.04);
  const tick = Math.floor(time * 0.5 + item.glitchDelay * 9);
  const keep = hash2D(Math.floor(item.glitchDelay * 65536), tick, seed);
  return smoothMotion((coverage - keep) / 0.04);
}

function plotterVisible(progress, delay) {
  return progress >= 0.999 || (progress > 0.001 && plotterGlitchProgress(progress, delay) > 0);
}

function simulatorItemAnim(item, progress, effect, time) {
  const rank = item.order;
  const type = effectType(effect);
  const revealByPlotter = type !== 'calore' && type !== 'emissioni';
  const alpha = revealByPlotter ? Number(plotterVisible(progress, item.glitchDelay)) : 1;
  const anim = { alpha, scale: 1, dx: 0, dy: 0 };
  if (!alpha) return anim;

  switch (type) {
    case 'calore':
      anim.alpha = progress > 0.87 * rank + .024 ? 0.95 : 0;
      break;
    case 'emissioni': {
      // La timeline accende o spegne ogni quadratino; la nube mantiene il suo movimento.
      const enabled = progress > 0 && (progress >= 1 || item.glitchDelay < progress);
      const animated = enabled ? .72 * emissionVisibility(item, effectLevel(effect.intensity), time) : 0;
      anim.alpha = Math.max(animated, item.persistent ? .64 : 0);
      break;
    }
    case 'comunita': {
      anim.spike = item.spike * smoothMotion((progress - .18) / .75);
      const offset = item.glitchDelay * Math.PI * 2;
      const phase = offset + time * .85;
      const distance = item.size * (.35 + item.spike * .25);
      const vibration = item.size * .12 * anim.spike ** 2;
      anim.dx = Math.cos(phase) * distance + Math.sin(time * 47 + offset) * vibration;
      anim.dy = Math.sin(phase * 1.27) * distance + Math.cos(time * 43 + offset * 1.7) * vibration;
      break;
    }
    case 'posti-di-lavoro':
    case 'flora-fauna': {
      const job = type === 'posti-di-lavoro';
      if (!job && item.glitchDelay < 0.5) break;
      const distance = item.size * (job ? 0.33 : 0.38);
      const phase = item.glitchDelay * Math.PI * 2 + time * (job ? 1.2 : 1.65);
      anim.dx = Math.cos(phase) * distance;
      anim.dy = Math.sin(phase * 1.43) * distance;
      break;
    }
    case 'tralicci':
      anim.light = pylonImpulse(rank, time);
      break;
  }
  return anim;
}

function motionColor(color, anim) {
  const light = anim.light || 0;
  if (!light) return color;
  const hex = Number.parseInt(color.slice(1), 16);
  const target = [16, 8, 0].map((shift, index) => {
    const value = (hex >> shift) & 255;
    return Math.round(value + ([255, 255, 219][index] - value) * light);
  });
  return `rgb(${target.join(',')})`;
}

const AQUIFER_COLOR_STEPS = 12;
const aquiferChannels = [STUDIO_EFFECT_COLORS.water, STUDIO_EFFECT_COLORS.contaminatedWater]
  .map(hex => [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16)));
const AQUIFER_COLORS = Array.from({ length: AQUIFER_COLOR_STEPS + 1 }, (_, index) => {
  const color = aquiferChannels[0].map((value, channel) =>
    Math.round(value + (aquiferChannels[1][channel] - value) * index / AQUIFER_COLOR_STEPS));
  return `rgb(${color.join(',')})`;
});

function aquiferColor(reach, contamination) {
  const strength = contamination / 100;
  const dirt = strength <= 0 ? 0 : strength >= 1 ? 1
    : smoothMotion((strength - reach + .045) / .09);
  return AQUIFER_COLORS[Math.round(dirt * AQUIFER_COLOR_STEPS)];
}

function drawAquiferSimulator(ctx, item, contamination) {
  ctx.save();
  ctx.translate(item.x, item.y);
  if (item.rot) ctx.rotate(item.rot);
  for (const strip of item.ribbon.strips) {
    ctx.fillStyle = aquiferColor(strip.reach, contamination);
    ctx.fillRect(strip.x, strip.y, strip.width, strip.height);
  }
  ctx.restore();
}

function drawShapeCanvas(ctx, item, anim) {
  if (anim.alpha <= 0.01 || anim.scale <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = anim.alpha * (item.opacity ?? 1);
  ctx.translate(item.x + anim.dx, item.y + anim.dy);
  if (item.rot) ctx.rotate(item.rot);
  ctx.scale(anim.scale, anim.scale);

  const s = item.size;
  ctx.fillStyle = motionColor(item.color, anim);
  ctx.strokeStyle = ctx.fillStyle;

  const motif = getVectorMotif(item);
  if (motif) {
    ctx.scale(item.w, item.h);
    for (const stroke of motif) {
      const strokeWidth = getMotifStrokeWidth(item, stroke);
      if (strokeWidth) {
        if (item.shape === 'house-outline') ctx.fill(stroke.path);
        ctx.lineWidth = strokeWidth;
        ctx.stroke(stroke.path);
      } else {
        ctx.fillStyle = motionColor(stroke.fill || item.color, anim);
        ctx.fill(stroke.path);
      }
    }
    ctx.restore();
    return;
  }

  switch (item.shape) {
    case 'bar': {
      ctx.fillRect(-item.w / 2, -item.h / 2, item.w, item.h);
      break;
    }
    case 'capsule': {
      const w = item.w, h = item.h, r = h / 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, r);
      ctx.fill();
      break;
    }
    case 'triangle': {
      const r = s * 0.62;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.86, r * 0.7);
      ctx.lineTo(-r * 0.86, r * 0.7);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'field-grid': {
      const { mesh, stroke } = item.field;
      ctx.lineWidth = stroke;
      ctx.stroke(mesh);
      break;
    }
    case 'community-dot': {
      const spike = anim.spike ?? item.spike;
      ctx.beginPath();
      if (spike <= .001) ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
      else {
        const points = communityOutline(s, spike);
        ctx.moveTo(...points[0]);
        for (const point of points.slice(1)) ctx.lineTo(...point);
        ctx.closePath();
      }
      ctx.fill();
      break;
    }
    case 'job-circle': {
      ctx.lineWidth = s * JOB_STROKE_RATIO;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, s * JOB_RADIUS_RATIO, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'flora-dot': {
      ctx.beginPath();
      ctx.arc(0, 0, s * FLORA_RADIUS_RATIO, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hollow-circle': {
      ctx.lineWidth = Math.max(1.6, s * 0.22);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'plus': {
      const arm = s * 0.56;
      ctx.lineWidth = Math.max(2.2, s * 0.28);
      ctx.beginPath();
      ctx.moveTo(-arm, 0); ctx.lineTo(arm, 0);
      ctx.moveTo(0, -arm); ctx.lineTo(0, arm);
      ctx.stroke();
      break;
    }
    case 'zigzag': {
      const w = item.w * 0.5, h = item.h * 0.45;
      ctx.lineWidth = Math.max(1.8, s * 0.2);
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      ctx.moveTo(-w, h);
      ctx.lineTo(-w * 0.33, -h);
      ctx.lineTo(w * 0.33, h);
      ctx.lineTo(w, -h);
      ctx.stroke();
      break;
    }
    case 'hollow-rect': {
      ctx.lineWidth = Math.max(1.6, s * 0.18);
      ctx.strokeRect(-item.w / 2, -item.h / 2, item.w, item.h);
      break;
    }
    case 'square': {
      ctx.fillRect(-s / 2, -s / 2, s, s);
      break;
    }
    case 'halftone': {
      ctx.beginPath();
      ctx.arc(0, 0, s * HALFTONE_RADIUS_RATIO, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'wave': {
      ctx.lineWidth = Math.max(1.6, item.h);
      ctx.beginPath();
      const hw = item.w / 2;
      ctx.moveTo(-hw, 0);
      ctx.quadraticCurveTo(-hw * 0.5, -item.h * 1.1, 0, 0);
      ctx.quadraticCurveTo(hw * 0.5, item.h * 1.1, hw, 0);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

function getNoiseHatch(line, progress) {
  if (progress === 0) return;
  const { gap, stops } = line.hatch;
  const dx = line.x2 - line.x1, dy = line.y2 - line.y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length, ny = dx / length;
  // Comparsa come i pallini del calore: prima le zone più calde, poi i bordi.
  const coordinates = stops.map(({ t, width, order }) => ({
    x: line.x1 + dx * t, y: line.y1 + dy * t,
    halfWidth: gap * width * smoothMotion((progress - order * .73) / .26) / 2
  }));
  if (coordinates.every(point => point.halfWidth <= 0.01)) return;
  const front = coordinates.map(({ x, y, halfWidth }) => [x + nx * halfWidth, y + ny * halfWidth]);
  const back = coordinates.map(({ x, y, halfWidth }) => [x - nx * halfWidth, y - ny * halfWidth]).reverse();
  return [...front, ...back];
}

function drawNoiseHatch(ctx, line, progress) {
  const points = getNoiseHatch(line, progress);
  if (!points) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = line.color;
  ctx.fill();
}

function getConnectorStops(line, time) {
  const [start, end] = line.motionSpan;
  const samples = Math.max(2, Math.ceil(Math.abs(end - start) * 24));
  return Array.from({ length: samples + 1 }, (_, i) => {
    const t = i / samples;
    const light = pylonImpulse(start + (end - start) * t, time);
    return { t, color: motionColor(line.color, { light }) };
  });
}

function getConnectorPaint(ctx, line, anim, time, simulatorMotion) {
  if (!simulatorMotion || !line.motionSpan) return motionColor(line.color, anim);
  const gradient = ctx.createLinearGradient(line.x1, line.y1, line.x2, line.y2);
  for (const { t, color } of getConnectorStops(line, time)) {
    gradient.addColorStop(t, color);
  }
  return gradient;
}

// Posizioni sulla tavola 1230 × 855, dalle composizioni di riferimento.
const PANEL_LAYOUT = {
  calore: { x: 435, y: 40, scale: 1.20, flip: true },
  rumore: { x: 1070, y: 628, anchorX: 650, anchorY: 620, angle: 0.88, scale: 0.93 },
  emissioni: { x: 875, y: -160, scale: 1.06 },
  'valore-immobiliare': { x: 460, y: -20, scale: 0.86, flip: true },
  'posti-di-lavoro': { x: -158, y: -370, scale: 0.82 },
  comunita: { x: 470, y: 120, scale: 1.24 },
  'consumo-suolo': { x: 0, y: 0 },
  'flora-fauna': { x: 465, y: 0, scale: 1.12 },
  falda: { x: 480, y: 0 },
  tralicci: { x: 100, y: -18, scale: 0.57 },
  'pressione-rete': { x: 460, y: -135, scale: 1.34 },
};

const FIELD_POSITIONS = [
  [45, 6], [153, 40], [98, 179], [230, 145], [1215, 267],
  [1020, 306], [1154, 334], [1255, 390], [140, 463], [90, 562],
  [882, 590], [1020, 544], [1138, 589], [1210, 676], [830, 675],
  [982, 695], [932, 808], [1069, 795], [1181, 836],
  [12, 93], [1169, 105], [195, 217], [1095, 245], [1000, 407],
  [1209, 417], [230, 479], [35, 651], [140, 786], [1190, 753],
];

const PANEL_AQUIFER = [[
  [0.105, -0.10], [0.22, 0.025], [0.37, 0.18], [0.54, 0.28],
  [0.72, 0.36], [0.82, 0.48], [0.96, 0.62], [1.18, 0.80],
]];

// Adattatore per il pannello: stessa composizione dello studio, senza i suoi controlli.
export function createStudioRenderer(canvas, width, height, pixelRatio = 1) {
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  let layers = [];
  let previousCategory, previousIntensity;
  const sourceWidth = 680;

  return (category, level, progress, time) => {
    const intensity = Math.round(clamp(level / 3, 0, 1) * 200);
    // Per Ambiente le parcelle e i tracciati sono stabili. Lo slider ne regola
    // comparsa e contaminazione senza ricalcolare i tracciati durante il trascinamento.
    const environment = category === 'ambiente';
    const geometryIntensity = environment ? 200 : 64 + intensity * 0.68;
    if (category !== previousCategory || geometryIntensity !== previousIntensity) {
      layers = RENDER_ORDER_IDS.flatMap((id, index) => {
        const config = EFFECTS_CONFIG.find((entry) => entry.id === id && entry.category === category);
        if (!config) return [];
        let layerIntensity = geometryIntensity;
        if (id === 'posti-di-lavoro') layerIntensity = 200 - 122 * intensity / 200;
        if (id === 'emissioni') layerIntensity = 100 + intensity * 0.50;
        const effect = { ...config, active: true, logic: config.defaultLogic, intensity: layerIntensity };
        if (effect.brownfield !== undefined) effect.brownfield = 0;
        if (id === 'falda') effect.courses = PANEL_AQUIFER;
        const layer = generateEffectLayer(effect, sourceWidth, height, index);
        if (id === 'consumo-suolo') {
          const fields = layer.items.slice();
          layer.items = FIELD_POSITIONS.map(([x, y], i) => {
            const field = fields[i] ?? fields[(i * 7) % fields.length];
            return { ...field, x, y, rank: hash2D(i, 17, index) };
          });
        }
        const delays = createRNG(hash2D(index, 738, state.variation) * 0x100000000);
        const cloudScale = 15 / Math.min(sourceWidth, height);
        for (const item of layer.items) {
          item.glitchDelay = delays();
          if (id === 'emissioni') {
            item.cloudX = item.x * cloudScale;
            item.cloudY = item.y * cloudScale;
          }
        }
        for (const line of layer.lines) line.glitchDelay = delays();
        const items = id === 'emissioni' ? layer.items.filter(({ x, y }) => {
          const screenX = PANEL_LAYOUT.emissioni.x + x * PANEL_LAYOUT.emissioni.scale;
          return hash2D(Math.round(x * 8), Math.round(y * 8), index) < smoothMotion((screenX - 555) / 270);
        }) : layer.items;
        if (id === 'emissioni') {
          const { x, y, scale } = PANEL_LAYOUT.emissioni;
          const onScreen = items.filter((item) => {
            const screenX = x + item.x * scale;
            const screenY = y + item.y * scale;
            return screenX >= 670 && screenX <= width - 18 && screenY >= 30 && screenY <= height - 20;
          });
          onScreen.sort((a, b) => a.glitchDelay - b.glitchDelay);
          for (const item of onScreen.slice(0, 44)) item.persistent = true;
        }
        const primary = { effect, items, lines: layer.lines, layout: PANEL_LAYOUT[id] };
        const secondaryLayout = id === 'tralicci' ? { x: 800, y: 474, scale: 0.53, angle: -0.28 }
          : id === 'valore-immobiliare' ? { x: 796, y: -40, scale: 0.88 } : null;
        if (!secondaryLayout) return [primary];
        const extra = generateEffectLayer(effect, sourceWidth, height, index + RENDER_ORDER_IDS.length);
        for (const item of [...extra.items, ...extra.lines]) item.glitchDelay = delays();
        return [primary, { effect, ...extra, layout: secondaryLayout }];
      });
      previousCategory = category;
      previousIntensity = geometryIntensity;
    }

    const amount = intensity / 200;
    const visibility = environment ? progress * (0.32 + amount * 0.68) : progress;
    ctx.clearRect(0, 0, width, height);
    for (const { effect, items, lines, layout } of layers) {
      const { x, y, scale = 1, flip = false, angle = 0, anchorX = 0, anchorY = 0 } = layout;
      ctx.save();
      ctx.translate(x, y);
      if (angle) ctx.rotate(angle);
      ctx.scale(flip ? -scale : scale, scale);
      if (anchorX || anchorY) ctx.translate(-anchorX, -anchorY);
      for (const line of lines) {
        if (line.hatch) {
          drawNoiseHatch(ctx, line, progress);
          continue;
        }
        const anim = simulatorItemAnim(line, progress, effect, time);
        if (anim.alpha <= 0.01) continue;
        ctx.save();
        ctx.globalAlpha = anim.alpha * (line.opacity ?? 0.85);
        ctx.strokeStyle = getConnectorPaint(ctx, line, anim, time, true);
        ctx.lineWidth = line.strokeWidth;
        if (effect.id === 'tralicci') ctx.setLineDash(getPylonDash(line));
        ctx.beginPath();
        ctx.moveTo(line.x1, line.y1);
        ctx.lineTo(line.x2, line.y2);
        ctx.stroke();
        ctx.restore();
      }
      const flora = effect.id === 'flora-fauna';
      const visibleCount = flora ? Math.round(items.length * (0.50 - amount * 0.34)) : items.length;
      for (let i = 0; i < visibleCount; i++) {
        const item = items[i];
        if (item.ribbon) drawAquiferSimulator(ctx, item, amount * 100);
        else {
          if (effect.id === 'consumo-suolo') {
            item.color = item.rank < amount * 0.68 ? STUDIO_EFFECT_COLORS.brownfield : effect.color;
          }
          drawShapeCanvas(ctx, item, simulatorItemAnim(item, flora ? progress : visibility, effect, time));
        }
      }
      ctx.restore();
    }
  };
}
