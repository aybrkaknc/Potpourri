// Builds a little-endian TIFF block from { ifd0, exif, gps } entry lists.
export function buildTiff({ ifd0 = [], exif = [], gps = [] }) {
  const parts = [];
  let size = 8;
  const alloc = (n) => { const at = size; size += n + (n % 2); return at; };
  const blobs = [];
  const writeIfd = (entries, pointerFor) => {
    const all = [...entries];
    for (const [id, target] of Object.entries(pointerFor)) all.push({ id: Number(id), type: 4, ptr: target });
    all.sort((a, b) => a.id - b.id);
    const at = alloc(2 + all.length * 12 + 4);
    return { at, all };
  };
  const exifIfd = exif.length ? writeIfd(exif, {}) : null;
  const gpsIfd = gps.length ? writeIfd(gps, {}) : null;
  const ptrs = {};
  if (exifIfd) ptrs[0x8769] = exifIfd.at;
  if (gpsIfd) ptrs[0x8825] = gpsIfd.at;
  const ifd0Ifd = writeIfd(ifd0, ptrs);

  const buf = new Uint8Array(4096);
  const dv = new DataView(buf.buffer);
  buf.set([0x49, 0x49, 0x2a, 0x00]);
  dv.setUint32(4, ifd0Ifd.at, true);
  let dataAt = size;
  const emit = ({ at, all }) => {
    dv.setUint16(at, all.length, true);
    all.forEach((e, i) => {
      const p = at + 2 + i * 12;
      dv.setUint16(p, e.id, true);
      dv.setUint16(p + 2, e.type, true);
      if (e.ptr != null) { dv.setUint16(p + 2, 4, true); dv.setUint32(p + 4, 1, true); dv.setUint32(p + 8, e.ptr, true); return; }
      const bytes = e.bytes;
      const count = e.count;
      dv.setUint32(p + 4, count, true);
      if (bytes.length <= 4) buf.set(bytes, p + 8);
      else { dv.setUint32(p + 8, dataAt, true); buf.set(bytes, dataAt); dataAt += bytes.length + (bytes.length % 2); }
    });
  };
  emit(ifd0Ifd);
  if (exifIfd) emit(exifIfd);
  if (gpsIfd) emit(gpsIfd);
  return buf.subarray(0, dataAt);
}

const ascii = (id, s) => ({ id, type: 2, count: s.length + 1, bytes: Uint8Array.from([...s].map((c) => c.charCodeAt(0)).concat(0)) });
const short = (id, v) => ({ id, type: 3, count: 1, bytes: Uint8Array.from([v & 0xff, v >> 8]) });
const rationals = (id, pairs) => {
  const b = new Uint8Array(pairs.length * 8);
  const dv = new DataView(b.buffer);
  pairs.forEach(([n, d], i) => { dv.setUint32(i * 8, n, true); dv.setUint32(i * 8 + 4, d, true); });
  return { id, type: 5, count: pairs.length, bytes: b };
};

export function jpegWith(tiff, extraSegments = []) {
  const header = Uint8Array.from([0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff]);
  const len = header.length + 2;
  const app1 = Uint8Array.from([0xff, 0xe1, len >> 8, len & 0xff, ...header]);
  const sos = [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9];
  return Uint8Array.from([0xff, 0xd8, ...extraSegments, ...app1, ...sos]);
}

export const sample = buildTiff({
  ifd0: [ascii(0x010f, 'Canon'), ascii(0x0110, 'Canon EOS R6'), short(0x0112, 6)],
  exif: [rationals(0x829a, [[1, 250]]), rationals(0x829d, [[4, 1]]), short(0x8827, 200), ascii(0x9003, '2026:06:12 18:41:00')],
  gps: [
    ascii(0x0001, 'N'), rationals(0x0002, [[41, 1], [30, 1], [0, 1]]),
    ascii(0x0003, 'W'), rationals(0x0004, [[28, 1], [0, 1], [36, 1]]),
  ],
});

