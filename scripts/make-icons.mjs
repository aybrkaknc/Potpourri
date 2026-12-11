import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = [16, 32, 48, 128];
const SS = 4;

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
};

function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Geometry in a 96 unit box, same as icons/icon.svg
const segDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};
const inRoundRect = (x, y) => {
  const r = 22, cx = Math.min(Math.max(x, r), 96 - r), cy = Math.min(Math.max(y, r), 96 - r);
  return Math.hypot(x - cx, y - cy) <= r;
};
const inP = (x, y) => {
  let d = Math.min(
    segDist(x, y, 34, 70, 34, 26),
    segDist(x, y, 34, 26, 52, 26),
    segDist(x, y, 52, 52, 34, 52),
  );
  if (x >= 52) d = Math.min(d, Math.abs(Math.hypot(x - 52, y - 39) - 13));
  return d <= 4;
};
const inDot = (x, y) => Math.hypot(x - 68, y - 68) <= 7;

function sample(x, y) {
  if (!inRoundRect(x, y)) return null;
  if (inDot(x, y)) return [0xef, 0x9f, 0x27];
  if (inP(x, y)) return [0xf1, 0xef, 0xe8];
  return [0x2c, 0x2c, 0x2a];
}

function render(size) {
  const out = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = sample(((px + (sx + 0.5) / SS) / size) * 96, ((py + (sy + 0.5) / SS) / size) * 96);
          if (c) { r += c[0]; g += c[1]; b += c[2]; a++; }
        }
      }
      const i = (py * size + px) * 4;
      if (a) {
        out[i] = Math.round(r / a);
        out[i + 1] = Math.round(g / a);
        out[i + 2] = Math.round(b / a);
        out[i + 3] = Math.round((a / (SS * SS)) * 255);
      }
    }
  }
  return out;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="22" fill="#2C2C2A"/><path d="M34 70V26h18a13 13 0 0 1 0 26H34" fill="none" stroke="#F1EFE8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="68" cy="68" r="7" fill="#EF9F27"/></svg>
`;

await mkdir(join(root, 'icons'), { recursive: true });
await writeFile(join(root, 'icons/icon.svg'), svg);
for (const size of SIZES) await writeFile(join(root, `icons/icon-${size}.png`), png(size, render(size)));
console.log('Icons written');
