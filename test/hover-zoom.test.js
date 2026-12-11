import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitSize, parseSrcset, pickSource, placePreview, worthShowing } from '../src/tools/hover-zoom/resolve.js';

const base = 'https://example.com/page/';

test('parses srcset with w and x descriptors', () => {
  assert.deepEqual(parseSrcset('a.jpg 480w, b.jpg 1080w'), [
    { url: 'a.jpg', value: 480, unit: 'w' },
    { url: 'b.jpg', value: 1080, unit: 'w' },
  ]);
  assert.equal(parseSrcset('a.jpg, b.jpg 2x').length, 2);
  assert.deepEqual(parseSrcset(''), []);
});

test('prefers the largest srcset candidate, resolved against base', () => {
  const r = pickSource({ src: 's.jpg', srcset: 'a.jpg 480w, big.jpg 2000w', base });
  assert.deepEqual(r, { url: 'https://example.com/page/big.jpg', reason: 'srcset' });
});

test('uses a wrapping image link when no srcset', () => {
  const r = pickSource({ src: 'thumb.jpg', href: 'https://cdn.example.com/full.png?x=1', base });
  assert.equal(r.url, 'https://cdn.example.com/full.png?x=1');
  assert.equal(r.reason, 'link');
});

test('ignores a link that is not an image', () => {
  const r = pickSource({ src: 'thumb.jpg', href: 'https://example.com/article', base });
  assert.equal(r.reason, 'src');
});

test('falls back to data hints, then src', () => {
  assert.equal(pickSource({ src: 't.jpg', dataset: { full: '/big.jpg' }, base }).reason, 'data-full');
  assert.equal(pickSource({ src: 't.jpg', dataset: { src: 'lazy.jpg' }, base }).reason, 'data-src');
  assert.equal(pickSource({ currentSrc: 'https://x.test/c.jpg', src: 't.jpg', base }).url, 'https://x.test/c.jpg');
  assert.equal(pickSource({ base }), null);
});

test('only shows previews that add detail', () => {
  assert.equal(worthShowing({ width: 100, height: 100 }, { width: 100, height: 100 }), false);
  assert.equal(worthShowing({ width: 100, height: 100 }, { width: 800, height: 600 }), true);
});

test('fits to the viewport without upscaling', () => {
  assert.deepEqual(fitSize({ width: 4000, height: 2000 }, 1000, 1000), { width: 1000, height: 500 });
  assert.deepEqual(fitSize({ width: 200, height: 100 }, 1000, 1000), { width: 200, height: 100 });
});

test('places the preview inside the viewport on the roomier side', () => {
  const view = { width: 1000, height: 800 };
  const size = { width: 300, height: 200 };
  assert.equal(placePreview({ x: 100, y: 400 }, size, view).left, 120);
  assert.equal(placePreview({ x: 950, y: 400 }, size, view).left, 630);
  assert.equal(placePreview({ x: 500, y: 5 }, size, view).top, 8);
});
