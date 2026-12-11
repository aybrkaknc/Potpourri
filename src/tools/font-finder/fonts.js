// Pure-ish helpers (canvas for measuring only) shared by the inspector.

export function splitStack(value) {
  const out = [];
  let cur = '';
  let quote = '';
  for (const ch of value) {
    if (quote) {
      if (ch === quote) quote = '';
      else cur += ch;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ',') {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

export const GENERIC = new Set([
  'serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif',
  'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong',
]);

// A font counts as available when adding it in front of a base font changes the text width.
export function pickUsedFamily(stack, measure) {
  const bases = ['monospace', 'serif', 'sans-serif'];
  for (const family of stack) {
    if (GENERIC.has(family.toLowerCase())) return { family, generic: true };
    const quoted = /[\s\d]/.test(family) ? `"${family}"` : family;
    if (bases.some((base) => measure(`${quoted}, ${base}`) !== measure(base))) return { family, generic: false };
  }
  return { family: stack[stack.length - 1] || '', generic: true };
}

export function canvasMeasurer() {
  const ctx = document.createElement('canvas').getContext('2d');
  const probe = 'mmmmmmmmmmlliWW@#';
  return (font) => {
    ctx.font = `72px ${font}`;
    return ctx.measureText(probe).width;
  };
}

export function googleFontsUrl(family) {
  return `https://fonts.google.com/?query=${encodeURIComponent(family)}`;
}
