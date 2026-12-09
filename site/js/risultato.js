import { CATEGORIES, ORDER } from './content.js';
import { FRASI_SCENARI } from './frasi-scenari.js';

export function scenarioDetails(steps) {
  const levels = ORDER.map((key) => 1 + Math.round(steps[key]));
  const total = levels.reduce((sum, level) => sum + level, 0);
  const [suffix, rating] = total <= 5 ? ['RA', 'Rassicurante']
    : total <= 8 ? ['MO', 'Moderato']
    : total <= 12 ? ['CR', 'Critico'] : ['ES', 'Estremo'];
  return { levels, suffix, rating, phrase: FRASI_SCENARI[levels.join('')] };
}

export function showResult(steps) {
  const { levels, suffix, rating, phrase } = scenarioDetails(steps);
  const participant = String(1 + Math.floor(Math.random() * 99)).padStart(2, '0');
  document.getElementById('result-code').textContent = participant + '-' + suffix;
  document.getElementById('result-rating').textContent = 'Scenario ' + rating.toLowerCase();
  document.getElementById('result-summary').textContent = phrase;
  document.getElementById('result-levels').replaceChildren(...ORDER.map((key, i) => {
    const item = document.createElement('li');
    item.textContent = CATEGORIES[key].label + ': ' + levels[i];
    return item;
  }));
}
