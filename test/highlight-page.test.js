import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './support/github-page.js';

const HOME = 'https://github.com/o/r';
const fence = '<pre lang="crv"><code>= Old</code></pre>';

test('replacing fenced text with identical text keeps its highlighting', async () => {
  const page = await openPage(HOME, {}, fence);
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
  page.document.querySelector('pre code').replaceChildren('= Old');
  await page.settle();
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
});

test('replacing a later text node of a fence with identical text keeps its highlighting', async () => {
  const page = await openPage(HOME, {}, '<pre lang="crv"><code>a\n\n<span>= Old</span></code></pre>');
  page.document.querySelector('pre span').replaceChildren('= Old');
  await page.settle();
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
  page.document.querySelector('pre span').firstChild.data = '= Old';
  await page.settle();
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
});

test('removed code is highlighted again when it returns', async () => {
  const url = 'https://github.com/o/r/blob/main/a.crv';
  const page = await openPage(url, { 'https://github.com/o/r/raw/main/a.crv': '= Line' }, fence);
  assert.deepEqual(page.highlighted('heading').sort(), ['= Line', '= Old']);
  const removed = [page.document.querySelector('pre code'), page.document.getElementById('LC1')].map(element => [element, element.parentElement]);
  for (const [element] of removed) element.remove();
  await page.settle();
  assert.deepEqual(page.highlighted('heading'), []);
  for (const [element, parent] of removed) parent.append(element);
  await page.settle();
  assert.deepEqual(page.highlighted('heading').sort(), ['= Line', '= Old']);
});

test('tokens and text nodes may split each other anywhere', async () => {
  const { window } = await openPage(HOME);
  const { colorText } = await import('../src/highlight.js');
  const names = ['Highlight', 'CSS', 'NodeFilter'];
  const before = names.map(name => globalThis[name]);
  for (const name of names) globalThis[name] = window[name];
  try {
    const code = window.document.createElement('code');
    code.append('ab', '', 'cd', 'ef', 'ghij');
    colorText(code, [{ start: 1, end: 5, scope: 'string' }, { start: 5, end: 6, scope: 'keyword' }, { start: 7, end: 8, scope: 'string' }, { start: 9, end: 20, scope: 'string' }]);
    assert.deepEqual([...window.CSS.highlights.get('carve-string')].map(String), ['b', 'cd', 'e', 'h', 'j']);
    assert.deepEqual([...window.CSS.highlights.get('carve-keyword')].map(String), ['f']);
    let reads = 0;
    const node = window.document.createElement('code');
    for (let i = 0; i < 400; i++) node.append('= Hello\n');
    colorText(node, Array.from({ length: 400 }, (_, i) => ({ get start() { reads++; return i * 8; }, end: i * 8 + 7, scope: 'heading' })));
    assert.equal(window.CSS.highlights.get('carve-heading').size, 400);
    assert.ok(reads < 400 * 10, `${reads} token reads`);
  } finally { names.forEach((name, index) => { globalThis[name] = before[index]; }); }
});
