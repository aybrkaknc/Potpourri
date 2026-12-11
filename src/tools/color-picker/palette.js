import { toHex } from './color.js';

// Injected into the page: counts the colors actually used by visible elements.
export function run() {
  const counts = new Map();
  const add = (value, weight) => {
    const m = value.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (!m) return;
    const alpha = m[4] === undefined ? 1 : Number(m[4]);
    if (alpha < 0.5) return;
    const hex = toHex([Number(m[1]), Number(m[2]), Number(m[3])]);
    counts.set(hex, (counts.get(hex) || 0) + weight);
  };
  const nodes = document.querySelectorAll('html, body, body *');
  const limit = Math.min(nodes.length, 4000);
  for (let i = 0; i < limit; i++) {
    const el = nodes[i];
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') continue;
    const area = Math.min(rect.width * rect.height, 1e6);
    add(cs.backgroundColor, area);
    if (el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) add(cs.color, area / 8);
    if (parseFloat(cs.borderTopWidth) > 0) add(cs.borderTopColor, 200);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([hex]) => hex);
}
