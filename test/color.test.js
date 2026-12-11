import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contrastRatio, parseColor, toHex, toHsl, toHslString, toRgbString, wcag } from '../src/tools/color-picker/color.js';

test('parses hex and rgb forms', () => {
  assert.deepEqual(parseColor('#fff'), [255, 255, 255]);
  assert.deepEqual(parseColor('#EF9F27'), [239, 159, 39]);
  assert.deepEqual(parseColor('rgb(10, 20, 30)'), [10, 20, 30]);
  assert.deepEqual(parseColor('rgba(10,20,30,0.5)'), [10, 20, 30]);
  assert.equal(parseColor('nope'), null);
  assert.equal(parseColor(''), null);
});

test('formats hex, rgb and hsl', () => {
  assert.equal(toHex([239, 159, 39]), '#EF9F27');
  assert.equal(toRgbString([1, 2, 3]), 'rgb(1, 2, 3)');
  assert.deepEqual(toHsl([255, 0, 0]), [0, 100, 50]);
  assert.deepEqual(toHsl([0, 0, 255]), [240, 100, 50]);
  assert.deepEqual(toHsl([128, 128, 128]), [0, 0, 50]);
  assert.equal(toHslString([0, 255, 0]), 'hsl(120, 100%, 50%)');
});

test('contrast matches WCAG reference values', () => {
  assert.equal(contrastRatio([0, 0, 0], [255, 255, 255]).toFixed(2), '21.00');
  assert.equal(contrastRatio([255, 255, 255], [255, 255, 255]).toFixed(2), '1.00');
  assert.equal(contrastRatio([119, 119, 119], [255, 255, 255]).toFixed(2), '4.48');
});

test('wcag thresholds', () => {
  assert.deepEqual(wcag(4.5), { aaLarge: true, aa: true, aaaLarge: true, aaa: false });
  assert.deepEqual(wcag(2.9), { aaLarge: false, aa: false, aaaLarge: false, aaa: false });
  assert.equal(wcag(7).aaa, true);
});
