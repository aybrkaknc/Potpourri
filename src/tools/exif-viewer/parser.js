// Pure EXIF reader and JPEG metadata stripper. No DOM, no chrome.* APIs.

const TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

const NAMES = {
  ifd0: {
    0x0100: 'ImageWidth', 0x0101: 'ImageLength', 0x010e: 'ImageDescription', 0x010f: 'Make', 0x0110: 'Model',
    0x0112: 'Orientation', 0x011a: 'XResolution', 0x011b: 'YResolution', 0x0128: 'ResolutionUnit',
    0x0131: 'Software', 0x0132: 'DateTime', 0x013b: 'Artist', 0x8298: 'Copyright',
  },
  exif: {
    0x829a: 'ExposureTime', 0x829d: 'FNumber', 0x8822: 'ExposureProgram', 0x8827: 'ISO', 0x9000: 'ExifVersion',
    0x9003: 'DateTimeOriginal', 0x9004: 'DateTimeDigitized', 0x9201: 'ShutterSpeedValue', 0x9202: 'ApertureValue',
    0x9204: 'ExposureBiasValue', 0x9207: 'MeteringMode', 0x9209: 'Flash', 0x920a: 'FocalLength',
    0x927c: 'MakerNote', 0x9286: 'UserComment', 0xa002: 'PixelXDimension', 0xa003: 'PixelYDimension',
    0xa402: 'ExposureMode', 0xa403: 'WhiteBalance', 0xa405: 'FocalLengthIn35mmFilm', 0xa406: 'SceneCaptureType',
    0xa431: 'BodySerialNumber', 0xa432: 'LensSpecification', 0xa433: 'LensMake', 0xa434: 'LensModel',
  },
  gps: {
    0x0001: 'GPSLatitudeRef', 0x0002: 'GPSLatitude', 0x0003: 'GPSLongitudeRef', 0x0004: 'GPSLongitude',
    0x0005: 'GPSAltitudeRef', 0x0006: 'GPSAltitude', 0x0007: 'GPSTimeStamp', 0x001d: 'GPSDateStamp',
  },
};

function findTiff(bytes) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (o) => dv.getUint16(o);
  const ascii = (o, n) => String.fromCharCode(...bytes.subarray(o, o + n));

  if (bytes.length > 4 && u16(0) === 0xffd8) {
    let o = 2;
    while (o + 4 <= bytes.length) {
      if (bytes[o] !== 0xff) break;
      const marker = bytes[o + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const len = u16(o + 2);
      if (marker === 0xe1 && ascii(o + 4, 6) === 'Exif\0\0') {
        return { format: 'JPEG', start: o + 10, end: Math.min(bytes.length, o + 2 + len) };
      }
      o += 2 + len;
    }
    return { format: 'JPEG', start: -1 };
  }
  if (bytes.length > 8 && ascii(0, 8) === '\x89PNG\r\n\x1a\n') {
    let o = 8;
    while (o + 12 <= bytes.length) {
      const len = dv.getUint32(o);
      const type = ascii(o + 4, 4);
      if (type === 'eXIf') return { format: 'PNG', start: o + 8, end: o + 8 + len };
      o += 12 + len;
    }
    return { format: 'PNG', start: -1 };
  }
  if (bytes.length > 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    let o = 12;
    while (o + 8 <= bytes.length) {
      const type = ascii(o, 4);
      const len = dv.getUint32(o + 4, true);
      if (type === 'EXIF') {
        let start = o + 8;
        if (ascii(start, 6) === 'Exif\0\0') start += 6;
        return { format: 'WebP', start, end: o + 8 + len };
      }
      o += 8 + len + (len % 2);
    }
    return { format: 'WebP', start: -1 };
  }
  const head = ascii(0, 4);
  if (head === 'II*\0' || head === 'MM\0*') return { format: 'TIFF', start: 0, end: bytes.length };
  return null;
}

function formatValue(type, count, raw) {
  if (type === 2) return String.fromCharCode(...raw).replace(/\0+$/g, '').trim();
  if (type === 7) {
    const printable = raw.every((b) => b === 0 || (b >= 32 && b < 127));
    return printable ? String.fromCharCode(...raw).replace(/\0+/g, '') : `<${raw.length} bytes>`;
  }
  return raw;
}

function readIfd(dv, tiff, offset, little, table, out, kind, depth = 0) {
  if (depth > 3 || offset <= 0 || tiff.start + offset + 2 > tiff.end) return {};
  const pointers = {};
  const n = dv.getUint16(tiff.start + offset, little);
  for (let i = 0; i < n; i++) {
    const e = tiff.start + offset + 2 + i * 12;
    if (e + 12 > tiff.end) break;
    const id = dv.getUint16(e, little);
    const type = dv.getUint16(e + 2, little);
    const count = dv.getUint32(e + 4, little);
    const size = (TYPE_SIZE[type] || 0) * count;
    if (!size) continue;
    let valueAt = e + 8;
    if (size > 4) valueAt = tiff.start + dv.getUint32(e + 8, little);
    if (valueAt + size > tiff.end || valueAt < 0) continue;

    if (id === 0x8769 || id === 0x8825 || id === 0xa005) {
      pointers[id] = dv.getUint32(e + 8, little);
      continue;
    }
    if (id === 0x927c) {
      out.push({ ifd: kind, id, name: 'MakerNote', value: `<${size} bytes>` });
      continue;
    }

    const read = [];
    const limit = Math.min(count, type === 2 || type === 7 ? count : 32);
    for (let k = 0; k < limit; k++) {
      const at = valueAt + k * TYPE_SIZE[type];
      switch (type) {
        case 1: case 2: case 7: read.push(dv.getUint8(at)); break;
        case 6: read.push(dv.getInt8(at)); break;
        case 3: read.push(dv.getUint16(at, little)); break;
        case 8: read.push(dv.getInt16(at, little)); break;
        case 4: read.push(dv.getUint32(at, little)); break;
        case 9: read.push(dv.getInt32(at, little)); break;
        case 11: read.push(dv.getFloat32(at, little)); break;
        case 12: read.push(dv.getFloat64(at, little)); break;
        case 5: {
          const d = dv.getUint32(at + 4, little);
          read.push(d ? dv.getUint32(at, little) / d : 0);
          break;
        }
        case 10: {
          const d = dv.getInt32(at + 4, little);
          read.push(d ? dv.getInt32(at, little) / d : 0);
          break;
        }
        default: break;
      }
    }
    let value = formatValue(type, count, read);
    if (id === 0x9286 && Array.isArray(read)) value = String.fromCharCode(...read.slice(8)).replace(/\0+/g, '').trim();
    if (Array.isArray(value) && value.length === 1) value = value[0];
    out.push({ ifd: kind, id, name: table[id] || `Tag 0x${id.toString(16).padStart(4, '0')}`, value });
  }
  return pointers;
}

const num = (v) => (Array.isArray(v) ? v[0] : v);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function gpsDecimal(dms, ref) {
  if (!Array.isArray(dms) || dms.length < 3) return null;
  const value = dms[0] + dms[1] / 60 + dms[2] / 3600;
  return /^[SW]/i.test(ref || '') ? -value : value;
}

function exposureText(v) {
  const t = num(v);
  if (!t) return null;
  return t >= 1 ? `${round(t, 1)}s` : `1/${Math.round(1 / t)}`;
}

export function summarize(tags) {
  const get = (name) => tags.find((t) => t.name === name)?.value;
  const make = get('Make'), model = get('Model');
  const camera = [make, model].filter(Boolean).join(' ').replace(/^(.+?) \1/, '$1') || null;
  const exposure = [
    exposureText(get('ExposureTime')),
    get('FNumber') ? `f/${round(num(get('FNumber')), 1)}` : null,
    get('ISO') ? `ISO ${num(get('ISO'))}` : null,
    get('FocalLength') ? `${round(num(get('FocalLength')), 1)}mm` : null,
  ].filter(Boolean).join(' ');
  const lat = gpsDecimal(get('GPSLatitude'), get('GPSLatitudeRef'));
  const lon = gpsDecimal(get('GPSLongitude'), get('GPSLongitudeRef'));
  return {
    camera,
    lens: get('LensModel') || null,
    exposure: exposure || null,
    date: get('DateTimeOriginal') || get('DateTime') || null,
    dimensions: get('PixelXDimension') && get('PixelYDimension')
      ? `${num(get('PixelXDimension'))} x ${num(get('PixelYDimension'))}` : null,
    software: get('Software') || null,
    gps: lat != null && lon != null ? { lat: round(lat, 6), lon: round(lon, 6) } : null,
    orientation: num(get('Orientation')) || 1,
  };
}

// Returns null when the format is not recognised, or { format, tags: [], summary } (empty if no EXIF).
export function parseExif(bytes) {
  const tiff = findTiff(bytes);
  if (!tiff) return null;
  const empty = { format: tiff.format, tags: [], summary: summarize([]) };
  if (tiff.start < 0 || tiff.start + 8 > bytes.length) return empty;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const order = String.fromCharCode(bytes[tiff.start], bytes[tiff.start + 1]);
  if (order !== 'II' && order !== 'MM') return empty;
  const little = order === 'II';
  if (dv.getUint16(tiff.start + 2, little) !== 42) return empty;

  const tags = [];
  try {
    const p0 = readIfd(dv, tiff, dv.getUint32(tiff.start + 4, little), little, NAMES.ifd0, tags, 'ifd0');
    if (p0[0x8769]) {
      const p1 = readIfd(dv, tiff, p0[0x8769], little, NAMES.exif, tags, 'exif');
      if (p1[0xa005]) readIfd(dv, tiff, p1[0xa005], little, {}, tags, 'interop');
    }
    if (p0[0x8825]) readIfd(dv, tiff, p0[0x8825], little, NAMES.gps, tags, 'gps');
  } catch {
    // Truncated or malformed file: keep what was read.
  }
  return { format: tiff.format, tags, summary: summarize(tags) };
}

export function isJpeg(bytes) {
  return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

function orientationSegment(value) {
  // Minimal APP1 with only the Orientation tag, so stripped photos still display upright.
  const seg = [
    0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, value & 0xff, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00,
  ];
  return Uint8Array.from(seg);
}

// Drops APP1 (EXIF, XMP) and APP13 (IPTC) without re-encoding. Keeps ICC profile and the image data.
export function stripJpegMetadata(bytes, { keepOrientation = true } = {}) {
  if (!isJpeg(bytes)) throw new Error('Not a JPEG');
  const orientation = keepOrientation ? parseExif(bytes)?.summary.orientation || 1 : 1;
  const parts = [bytes.subarray(0, 2)];
  if (orientation !== 1) parts.push(orientationSegment(orientation));
  let o = 2;
  while (o + 4 <= bytes.length && bytes[o] === 0xff) {
    const marker = bytes[o + 1];
    if (marker === 0xda) break;
    const len = (bytes[o + 2] << 8) | bytes[o + 3];
    if (marker !== 0xe1 && marker !== 0xed) parts.push(bytes.subarray(o, o + 2 + len));
    o += 2 + len;
  }
  parts.push(bytes.subarray(o));
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
