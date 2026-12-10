const STORAGE_KEY = 'clouded-projector-calibration-v1';

// Omografia da un quadrato di lato side a quattro punti in ordine orario.
export function cornerMatrix(points, side) {
  if (points.length !== 4 || !(side > 0) || !points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))) return null;
  const convex = points.every(([x, y], i) => {
    const [a, b] = points[(i + 1) % 4];
    const [c, d] = points[(i + 2) % 4];
    return (a - x) * (d - b) - (b - y) * (c - a) > 1e-6;
  });
  if (!convex) return null;

  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points;
  const ax = x1 - x2, ay = y1 - y2;
  const bx = x3 - x2, by = y3 - y2;
  const dx = x0 - x1 + x2 - x3, dy = y0 - y1 + y2 - y3;
  const det = ax * by - ay * bx;
  const g = (dx * by - dy * bx) / det;
  const h = (ax * dy - ay * dx) / det;
  return [
    (x1 * (1 + g) - x0) / side, (y1 * (1 + g) - y0) / side, 0, g / side,
    (x3 * (1 + h) - x0) / side, (y3 * (1 + h) - y0) / side, 0, h / side,
    0, 0, 1, 0,
    x0, y0, 0, 1,
  ];
}

export function calibrateProjector(canvas, { toggleFullscreen, onEffectsOnly }) {
  const panel = document.getElementById('calibration');
  const handles = [...panel.querySelectorAll('.calibration-point')];
  const status = document.getElementById('calibration-status');
  const maskToggle = document.getElementById('calibration-mask');
  const effectsToggle = document.getElementById('calibration-effects');
  const fullscreenButton = document.getElementById('calibration-fullscreen');
  const path = document.getElementById('projector-outline');
  let points = null;

  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (Array.isArray(saved?.points) && saved.points.every((p) => Array.isArray(p) && p.length === 2)
      && cornerMatrix(saved.points, 1)) points = saved.points;
    maskToggle.checked = saved?.mask === true;
    effectsToggle.checked = saved?.effectsOnly === true;
  } catch { /* La calibrazione può essere usata anche senza memoria persistente. */ }

  onEffectsOnly(effectsToggle.checked);

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ points, mask: maskToggle.checked, effectsOnly: effectsToggle.checked }));
      status.textContent = 'Calibrazione salvata.';
    } catch {
      status.textContent = 'Calibrazione applicata per questa sessione.';
    }
  }

  function defaultPoints() {
    const side = Math.min(innerWidth, innerHeight) * 0.92;
    const x = (1 - side / innerWidth) / 2;
    const y = (1 - side / innerHeight) / 2;
    return [[x, y], [1 - x, y], [1 - x, 1 - y], [x, 1 - y]];
  }

  function render() {
    const corners = (points || defaultPoints()).map(([x, y]) => [x * innerWidth, y * innerHeight]);
    const matrix = cornerMatrix(corners, Math.min(innerWidth, innerHeight));
    if (matrix) canvas.style.transform = `matrix3d(${matrix.join(',')})`;
    handles.forEach((handle, i) => {
      handle.style.left = `${corners[i][0]}px`;
      handle.style.top = `${corners[i][1]}px`;
    });
    canvas.style.clipPath = maskToggle.checked && path.hasAttribute('d')
      ? 'url(#projector-mask)' : '';
  }

  function toggle() {
    panel.hidden = !panel.hidden;
    document.documentElement.classList.toggle('calibrating', !panel.hidden);
    if (!panel.hidden) status.textContent = 'Trascina i quattro angoli. C per chiudere.';
    render();
  }

  function move(i, x, y) {
    const next = [...(points || defaultPoints())];
    next[i] = [Math.max(0, Math.min(1, x / innerWidth)), Math.max(0, Math.min(1, y / innerHeight))];
    if (!cornerMatrix(next, 1)) return;
    points = next;
    render();
  }

  handles.forEach((handle, i) => {
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', (event) => {
      if (handle.hasPointerCapture(event.pointerId)) move(i, event.clientX, event.clientY);
    });
    handle.addEventListener('lostpointercapture', save);
    handle.addEventListener('keydown', (event) => {
      const byKey = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      if (!Object.hasOwn(byKey, event.key)) return;
      event.preventDefault();
      const [x, y] = (points || defaultPoints())[i];
      const [dx, dy] = byKey[event.key];
      const step = event.shiftKey ? 10 : 1;
      move(i, x * innerWidth + dx * step, y * innerHeight + dy * step);
      save();
    });
  });
  document.getElementById('calibration-reset').addEventListener('click', () => {
    points = null;
    render();
    save();
  });
  document.getElementById('calibration-close').addEventListener('click', toggle);
  maskToggle.addEventListener('change', () => {
    render();
    save();
  });
  effectsToggle.addEventListener('change', () => {
    onEffectsOnly(effectsToggle.checked);
    save();
  });
  fullscreenButton.disabled = !document.fullscreenEnabled;
  fullscreenButton.addEventListener('click', async () => {
    try {
      await toggleFullscreen();
      if (document.fullscreenElement && !panel.hidden) toggle();
    } catch {
      status.textContent = 'Schermo intero non disponibile in questa finestra.';
    }
  });
  window.addEventListener('resize', render);
  document.addEventListener('fullscreenchange', () => {
    fullscreenButton.textContent = document.fullscreenElement ? 'Esci da schermo intero' : 'Schermo intero';
    render();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'c' && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) toggle();
  });
  render();

  return (loops, municipal) => {
    if (!loops.length) return;
    const outline = municipal ? 'comune' : 'centro abitato';
    path.setAttribute('d', loops.map((loop) => 'M' + loop.map(([x, y]) => `${x} ${y}`).join('L') + 'Z').join(' '));
    document.getElementById('calibration-mask-label').textContent = 'Maschera ' + outline;
    maskToggle.disabled = false;
    render();
  };
}
