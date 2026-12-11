// Pure source resolution for Hover Zoom. Input is plain data so it can be tested without a DOM.

const IMAGE_URL = /\.(jpe?g|png|gif|webp|avif|bmp|svg)(?:[?#].*)?$/i;
const DATA_HINTS = ['full', 'large', 'original', 'zoomImage', 'srcLarge', 'hires', 'src'];

export function parseSrcset(srcset) {
  if (!srcset) return [];
  return srcset
    .split(/,\s+(?=\S)|,$/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [url, descriptor = '1x'] = part.split(/\s+/);
      const value = parseFloat(descriptor);
      return { url, value: Number.isFinite(value) ? value : 1, unit: descriptor.endsWith('w') ? 'w' : 'x' };
    });
}

function abs(url, base) {
  try {
    return new URL(url, base).href;
  } catch {
    return null;
  }
}

// Order: largest srcset candidate, wrapping link to an image, data-* hints, then src.
export function pickSource({ src, currentSrc, srcset, href, dataset = {}, base }) {
  const candidates = parseSrcset(srcset);
  if (candidates.length) {
    const wide = candidates.filter((c) => c.unit === 'w');
    const pool = wide.length ? wide : candidates;
    const best = pool.reduce((a, b) => (b.value > a.value ? b : a));
    const url = abs(best.url, base);
    if (url) return { url, reason: 'srcset' };
  }
  if (href && IMAGE_URL.test(href)) {
    const url = abs(href, base);
    if (url) return { url, reason: 'link' };
  }
  for (const key of DATA_HINTS) {
    const value = dataset[key];
    if (value && !/\s/.test(value) && (key !== 'src' || IMAGE_URL.test(value) || value.startsWith('/'))) {
      const url = abs(value, base);
      if (url) return { url, reason: `data-${key}` };
    }
  }
  const raw = currentSrc || src;
  const url = raw ? abs(raw, base) : null;
  return url ? { url, reason: 'src' } : null;
}

// Preview is only useful when it shows more detail than the page already does.
export function worthShowing(shown, natural) {
  return natural.width > shown.width * 1.1 || natural.height > shown.height * 1.1;
}

export function fitSize(natural, maxW, maxH) {
  const scale = Math.min(maxW / natural.width, maxH / natural.height, 1);
  return { width: Math.round(natural.width * scale), height: Math.round(natural.height * scale) };
}

export function placePreview(cursor, size, view, gap = 20) {
  const roomRight = view.width - cursor.x - gap;
  const roomLeft = cursor.x - gap;
  const left = roomRight >= size.width || roomRight >= roomLeft
    ? Math.min(cursor.x + gap, Math.max(0, view.width - size.width))
    : Math.max(0, cursor.x - gap - size.width);
  const top = Math.min(Math.max(8, cursor.y - size.height / 2), Math.max(8, view.height - size.height - 8));
  return { left, top };
}
