import { listen, on } from '../core/router.js';

async function decode(blob) {
  try {
    return await createImageBitmap(blob);
  } catch {
    // SVG and a few other types only decode through an <img>.
    const url = URL.createObjectURL(blob);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

on('offscreen', 'encode', async ({ url, mime, quality }) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const source = await decode(await res.blob());
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const canvas = new OffscreenCanvas(width, height);
  const g = canvas.getContext('2d');
  if (mime === 'image/jpeg') {
    g.fillStyle = '#fff';
    g.fillRect(0, 0, width, height);
  }
  g.drawImage(source, 0, 0, width, height);
  const out = await canvas.convertToBlob({ type: mime, quality: quality / 100 });
  return { blobUrl: URL.createObjectURL(out), size: out.size };
});

on('offscreen', 'revoke', ({ blobUrl }) => URL.revokeObjectURL(blobUrl));

listen();
