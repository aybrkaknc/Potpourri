import { test } from 'node:test';
import assert from 'node:assert/strict';
import { jpegWith, sample } from './fixtures.js';
import { isJpeg, parseExif, stripJpegMetadata } from '../src/tools/exif-viewer/parser.js';

test('parses camera, exposure and date from a JPEG', () => {
  const result = parseExif(jpegWith(sample));
  assert.equal(result.format, 'JPEG');
  assert.equal(result.summary.camera, 'Canon EOS R6');
  assert.equal(result.summary.exposure, '1/250 f/4 ISO 200');
  assert.equal(result.summary.date, '2026:06:12 18:41:00');
  assert.equal(result.summary.orientation, 6);
});

test('decodes GPS with hemisphere signs', () => {
  const { gps } = parseExif(jpegWith(sample)).summary;
  assert.equal(gps.lat, 41.5);
  assert.equal(gps.lon, -28.01);
});

test('returns empty result for JPEG without EXIF and null for unknown data', () => {
  const plain = Uint8Array.from([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9]);
  assert.equal(parseExif(plain).tags.length, 0);
  assert.equal(parseExif(Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8, 9])), null);
});

test('survives truncated EXIF data', () => {
  const jpeg = jpegWith(sample);
  const cut = jpeg.subarray(0, 60);
  assert.doesNotThrow(() => parseExif(cut));
});

test('strip removes EXIF but keeps orientation and image data', () => {
  const jpeg = jpegWith(sample);
  assert.ok(isJpeg(jpeg));
  const stripped = stripJpegMetadata(jpeg);
  const after = parseExif(stripped);
  assert.equal(after.summary.camera, null);
  assert.equal(after.summary.gps, null);
  assert.equal(after.summary.orientation, 6);
  assert.deepEqual([...stripped.subarray(-9)], [0xff, 0xda, 0x00, 0x02, 0x11, 0x22, 0x33, 0xff, 0xd9]);
});

test('strip can drop orientation too', () => {
  const stripped = stripJpegMetadata(jpegWith(sample), { keepOrientation: false });
  assert.equal(parseExif(stripped).tags.length, 0);
});
