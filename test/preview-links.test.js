import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './support/github-page.js';

const BLOB = 'https://github.com/o/r/blob/main/docs/a.crv';
const RAW = 'https://github.com/o/r/raw/main/docs/a.crv';
const preview = async source => {
  const page = await openPage(BLOB, { [RAW]: source });
  return { page, root: page.preview() };
};
const links = root => [...root.querySelectorAll('a')].map(link => [link.getAttribute('href'), link.textContent]);

test('a malformed image URL becomes its alternative text', async () => {
  const { root } = await preview('= New\n\n![bad](https://[)\n\n![](https://[)\n\nEnd');
  assert.equal(root.querySelector('h1').textContent, 'New');
  assert.equal(root.querySelector('img'), null);
  assert.deepEqual(root.textContent.split(/\s+/).filter(Boolean), ['New', 'bad', 'Image', 'End']);
});

test('a malformed link does not stop the preview', async () => {
  const { root } = await preview('[a](\\\\\\\\[)\n\n[b](https://[)\n\n[c](d.crv)');
  assert.deepEqual(links(root).at(-1), ['https://github.com/o/r/blob/main/docs/d.crv', 'c']);
});

test('an external image inside a link keeps the link target', async () => {
  const { root } = await preview('[![Alt](https://img.example/p.png)](some.crv)');
  assert.deepEqual(links(root), [['https://github.com/o/r/blob/main/docs/some.crv', 'Alt']]);
});

test('external images are links, over HTTP and HTTPS, and other schemes are text', async () => {
  const { root } = await preview('![a](http://images.example.org/p.png) ![b](https://images.example.org/p.png) ![](http://images.example.org/q.png) ![c](ftp://images.example.org/p.png)');
  assert.deepEqual(links(root), [
    ['http://images.example.org/p.png', 'a'],
    ['https://images.example.org/p.png', 'b'],
    ['http://images.example.org/q.png', 'http://images.example.org/q.png'],
  ]);
  assert.equal(root.querySelector('img'), null);
  assert.match(root.textContent, /c\s*$/);
});

test('images on GitHub stay images', async () => {
  const { root } = await preview('![a](p.png) [![b](https://raw.githubusercontent.com/o/r/main/p.png)](c.crv)');
  assert.deepEqual([...root.querySelectorAll('img')].map(img => img.getAttribute('src')),
    ['https://github.com/o/r/raw/main/docs/p.png', 'https://raw.githubusercontent.com/o/r/main/p.png']);
});

test('fragment links scroll to literal and percent-encoded identifiers', async () => {
  const { page, root } = await preview('{id="50%"}\n= Half\n\n[Half][]\n\n{id="a b"}\n= Space\n\n[s](#a%20b) [missing](#100%)');
  const scrolled = [];
  page.window.Element.prototype.scrollIntoView = function () { scrolled.push(this.id); };
  page.window.addEventListener('error', event => { page.errors.push(event.error); });
  const results = [...root.querySelectorAll('a')].map(link => link.dispatchEvent(new page.window.MouseEvent('click', { bubbles: true, cancelable: true })));
  assert.deepEqual(page.errors, []);
  assert.deepEqual(scrolled, ['50%', 'a b']);
  assert.deepEqual(results, [false, false, true]);
});
