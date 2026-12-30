import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './support/github-page.js';

const BLOB = 'https://github.com/o/r/blob/main/docs/a.crv';
const RAW = 'https://github.com/o/r/raw/main/docs/a.crv';
const SOURCE = '= Title\n\n```js\nlet a = 1;\n```\n';

/** A page whose animation frames run only when asked. */
async function heldPage(source = SOURCE) {
  let frames = [];
  const page = await openPage(BLOB, { [RAW]: source }, '', run => { frames.push(run); });
  return Object.assign(page, { frame() { const due = frames; frames = []; for (const run of due) run(); } });
}

test('the preview shows before any code is colored', async () => {
  const page = await heldPage();
  assert.equal(page.preview().querySelector('h1').textContent, 'Title');
  assert.equal(page.preview().querySelector('[class^="hljs-"]'), null);
  page.frame();
  assert.deepEqual(page.highlighted('heading'), []);
  page.frame();
  assert.equal(page.preview().querySelector('.hljs-keyword').textContent, 'let');
  assert.deepEqual(page.highlighted('heading'), ['= Title']);
});

test('leaving a file before it is colored colors nothing', async () => {
  const page = await heldPage();
  await page.go('/o/r/blob/main/docs/b.txt');
  page.frame();
  page.frame();
  assert.deepEqual(page.highlighted('heading'), []);
  assert.deepEqual(page.errors, []);
});

test('a new file that shows before the next scan keeps the old colors out', async () => {
  const page = await heldPage();
  page.window.history.pushState(null, '', '/o/r/blob/main/docs/b.txt');
  page.showSource('= Other');
  page.frame();
  page.frame();
  assert.deepEqual(page.highlighted('heading'), []);
});

test('coloring waits for a file view that mounts late', async () => {
  const page = await heldPage();
  await page.go('/o/r/blob/main/docs/b.txt');
  page.frame();
  page.frame();
  const control = page.document.querySelector('ul[aria-label="File view"]');
  const { parentElement } = control;
  control.remove();
  await page.go('/o/r/blob/main/docs/a.crv');
  page.frame();
  page.frame();
  assert.equal(page.preview(), null);
  assert.deepEqual(page.highlighted('heading'), []);
  parentElement.prepend(control);
  await page.settle();
  assert.equal(page.preview().querySelector('[class^="hljs-"]'), null);
  page.frame();
  page.frame();
  assert.equal(page.preview().querySelector('.hljs-keyword').textContent, 'let');
  assert.deepEqual(page.highlighted('heading'), ['= Title']);
});

test('a preview opened from the source is colored', async () => {
  const page = await openPage(`${BLOB}?plain=1`, { [RAW]: SOURCE });
  assert.equal(page.preview(), null);
  assert.deepEqual(page.highlighted('heading'), ['= Title']);
  page.tab('Preview').querySelector('button').click();
  assert.equal(page.preview().querySelector('.hljs-keyword').textContent, 'let');
});

test('code in a language without a grammar stays plain and logs nothing', async () => {
  const page = await openPage(BLOB, { [RAW]: '```mermaid\ngraph TD\n```\n' });
  assert.equal(page.preview().querySelector('pre code').textContent.trim(), 'graph TD');
  assert.deepEqual(page.errors, []);
});
