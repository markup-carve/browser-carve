import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBlobUrl, resolveUrl } from '../src/page.js';

test('blob URL accepts only crv and retains ambiguous refs', () => {
  const page = parseBlobUrl('https://github.com/o/r/blob/feature/docs/file.crv?plain=1#L2');
  assert.equal(page.rawUrl, 'https://github.com/o/r/raw/feature/docs/file.crv');
  assert.equal(parseBlobUrl('https://github.com/o/r/blob/main/a.carve'), null);
  assert.equal(parseBlobUrl('https://example.com/o/r/blob/main/a.crv'), null);
});
test('links and images use their respective bases', () => {
  const base = 'https://github.com/o/r/blob/main/docs/file.crv';
  assert.equal(resolveUrl('other.crv', base, 'link'), 'https://github.com/o/r/blob/main/docs/other.crv');
  assert.equal(resolveUrl('img/x.png', base, 'image'), 'https://github.com/o/r/raw/main/docs/img/x.png');
  assert.equal(resolveUrl('#part', base, 'link'), '#part');
  assert.equal(resolveUrl('/docs/x', base, 'link'), '/docs/x');
});

 test('.carve is not a Carve file extension', () => {
  assert.equal(parseBlobUrl('https://github.com/o/r/blob/main/file.carve'), null);
});
