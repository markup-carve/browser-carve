import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './support/github-page.js';

const BLOB = 'https://github.com/o/r/blob/main/docs/a.crv';
const RAW = 'https://github.com/o/r/raw/main/docs/a.crv';
const selected = item => [item.hasAttribute('data-selected'), item.querySelector('button').getAttribute('aria-pressed')];

test('returning to a file previews its current contents', async () => {
  const files = { [RAW]: '= Old' };
  const page = await openPage(BLOB, files);
  assert.equal(page.preview().textContent.trim(), 'Old');
  await page.go('/o/r/blob/main/docs/b.txt');
  assert.equal(page.preview(), null);
  files[RAW] = '= New';
  page.showSource('= New');
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.equal(page.preview().textContent.trim(), 'New');
});

test('another revision of the shown file replaces the preview and keeps the selected tab', async () => {
  const files = { [RAW]: '= Old' };
  const page = await openPage(BLOB, files);
  page.showSource(files[RAW] = '= New');
  await page.settle();
  assert.equal(page.preview().textContent.trim(), 'New');
  assert.equal(page.document.querySelectorAll('[data-carve-preview]').length, 1);
  page.tab('Code').querySelector('button').click();
  page.showSource(files[RAW] = 'Plain');
  await page.settle();
  assert.equal(page.preview(), null);
  assert.deepEqual(page.highlighted('heading'), []);
  page.tab('Preview').querySelector('button').click();
  assert.equal(page.preview().textContent.trim(), 'Plain');
  assert.equal(page.requests.length, 3);
  page.showSource(files[RAW] = '---\ncarve: 0.1\n---');
  await page.settle();
  assert.equal(page.preview(), null);
  page.showSource(files[RAW] = '= Back');
  await page.settle();
  assert.equal(page.preview().textContent.trim(), 'Back');
});

test('a revision that only adds or removes lines replaces the preview', async () => {
  const files = { [RAW]: '= Title\n' };
  const page = await openPage(BLOB, files);
  page.showSource('= Title');
  for (const source of ['= Title\n\nMore\n', '= Title\n']) {
    page.showSource((files[RAW] = source).trimEnd());
    await page.settle();
    assert.equal(page.preview().textContent.includes('More'), source.includes('More'));
  }
  assert.equal(page.requests.length, 3);
});

test('a long file that shows some of its lines is requested again only once', async () => {
  const lines = Array.from({ length: 50 }, (_, i) => `Line ${i}`);
  const page = await openPage(BLOB, { [RAW]: lines.join('\n') });
  const show = (from, to) => {
    page.showSource(lines.slice(from, to).join('\n'));
    for (const element of [...page.document.querySelectorAll('[id^="LC"]')].reverse()) element.id = `LC${Number(element.id.slice(2)) + from}`;
  };
  for (const [from, to] of [[20, 50], [0, 50], [0, 20], [0, 50], [0, 20], [20, 50]]) { show(from, to); await page.settle(); }
  assert.equal(page.requests.length, 2);
  show(0, 50);
  await page.settle();
  page.window.history.pushState(null, '', '#L10');
  show(0, 20);
  await page.settle();
  assert.equal(page.preview(), null);
});

test('a source link wins over the selected tab when the revision changes too', async () => {
  const files = { [RAW]: '= Old' };
  const page = await openPage(BLOB, files);
  page.showSource(files[RAW] = '= New');
  await page.go('/o/r/blob/main/docs/a.crv#L1');
  assert.equal(page.preview(), null);
  assert.deepEqual(selected(page.tab('Code')), [true, 'true']);
});

test('a revision that appears during a request is requested too', async () => {
  const files = { [RAW]: '---\ncarve: 0.1\n---' };
  const page = await openPage(BLOB, files);
  const pending = [];
  page.window.fetch = () => new Promise(resolve => { pending.push(text => resolve({ ok: true, text: async () => text })); });
  page.showSource('---\ncarve: 0.3\n---');
  await page.settle();
  page.showSource('= Title');
  await page.settle();
  assert.equal(pending.length, 1);
  pending[0]('---\ncarve: 0.3\n---');
  await page.settle();
  assert.equal(pending.length, 2);
  pending[1]('= Title');
  await page.settle();
  assert.equal(page.preview().textContent.trim(), 'Title');
});

test('new line elements and lines that GitHub shows in another way cause no requests', async () => {
  const files = { [RAW]: '= Title\n\nText' };
  const page = await openPage(BLOB, files);
  page.showSource('= Title\n\nText');
  await page.settle();
  assert.equal(page.requests.length, 1);
  page.showSource('= Title\n\nText shown in another way');
  await page.settle();
  page.showSource('= Title\n\nText shown in another way');
  await page.settle();
  assert.equal(page.requests.length, 2);
  assert.equal(page.preview().querySelector('h1').textContent, 'Title');
});

test('removed lines are noticed after a line that GitHub shows in another way', async () => {
  const files = { [RAW]: '= Title\n\nGone' };
  const page = await openPage(BLOB, files);
  page.showSource('= Title\n\nGone, shown in another way');
  await page.settle();
  page.showSource(files[RAW] = '= Title');
  await page.settle();
  assert.equal(page.preview().textContent.trim(), 'Title');
});

test('a tab selected during a request stays selected when the address changed too', async () => {
  const page = await openPage(BLOB, { [RAW]: '= Title' });
  let respond;
  page.window.fetch = () => new Promise(resolve => { respond = text => resolve({ ok: true, text: async () => text }); });
  page.showSource('= Title shown in another way');
  await page.go('/o/r/blob/main/docs/a.crv#L1');
  await page.go('/o/r/blob/main/docs/a.crv#L2');
  page.tab('Preview').querySelector('button').click();
  respond('= Title');
  await page.settle();
  assert.equal(page.preview()?.textContent.trim(), 'Title');
  assert.deepEqual(selected(page.tab('Preview')), [true, 'true']);
});

test('a soft navigation to another Carve file requests it once', async () => {
  const page = await openPage(BLOB, { [RAW]: '= A', [RAW.replace('a.crv', 'c.crv')]: '= C' });
  await page.go('/o/r/blob/main/docs/c.crv');
  page.showSource('= C');
  await page.settle();
  assert.equal(page.requests.length, 2);
  assert.equal(page.preview().textContent.trim(), 'C');
});

test('a slow response from an earlier visit does not replace the current contents', async () => {
  const page = await openPage('https://github.com/o/r/blob/main/docs/b.txt');
  const pending = [];
  page.window.fetch = () => new Promise(resolve => { pending.push(text => resolve({ ok: true, text: async () => text })); });
  await page.go('/o/r/blob/main/docs/a.crv');
  await page.go('/o/r/blob/main/docs/b.txt');
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.equal(pending.length, 2);
  pending[0]('= Old');
  await page.settle();
  pending[1]('= New');
  await page.settle();
  assert.equal(page.preview().textContent.trim(), 'New');
});

test('a corrected version gets a preview on the next visit, with one request per visit', async () => {
  const files = { [RAW]: '---\ncarve: 0.1\n---\n\n= Title' };
  const page = await openPage(BLOB, files);
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.equal(page.preview(), null);
  assert.equal(page.requests.length, 1);
  await page.go('/o/r/blob/main/docs/b.txt');
  files[RAW] = '= Title';
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.equal(page.preview().textContent.trim(), 'Title');
  assert.equal(page.requests.length, 2);
});

test('rescans leave one click handler on the file view', async () => {
  const page = await openPage('https://github.com/o/r/blob/main/docs/b.txt', { [RAW]: '= Title' });
  const control = page.document.querySelector('ul[aria-label="File view"]');
  let handlers = 0;
  const add = control.addEventListener;
  control.addEventListener = function (...args) { handlers++; return add.apply(this, args); };
  for (let i = 0; i < 4; i++) await page.go('/o/r/blob/main/docs/a.crv');
  assert.equal(handlers, 1);
  page.tab('Code').querySelector('button').click();
  assert.equal(page.preview(), null);
  assert.deepEqual(selected(page.tab('Code')), [true, 'true']);
});

test('a cloned file view keeps working tabs', async () => {
  const page = await openPage(BLOB, { [RAW]: '= Title' });
  const control = page.document.querySelector('ul[aria-label="File view"]');
  control.replaceWith(control.cloneNode(true));
  await page.settle();
  page.tab('Code').querySelector('button').click();
  assert.equal(page.preview(), null);
  assert.equal(page.document.getElementById('code').style.display, '');
  page.tab('Preview').querySelector('button').click();
  assert.equal(page.preview().textContent.trim(), 'Title');
});

test('leaving a preview selects Code again and removes the source highlights', async () => {
  const page = await openPage(BLOB, { [RAW]: '= Old' });
  assert.deepEqual(selected(page.tab('Code')), [false, 'false']);
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
  await page.go('/o/r/blob/main/docs/b.txt');
  assert.deepEqual(selected(page.tab('Code')), [true, 'true']);
  assert.deepEqual(page.highlighted('heading'), []);
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.deepEqual(page.highlighted('heading'), ['= Old']);
});

test('leaving a preview keeps a tab that GitHub selected meanwhile', async () => {
  const page = await openPage(BLOB, { [RAW]: '= Old' });
  page.tab('Blame').toggleAttribute('data-selected', true);
  await page.go('/o/r/blame/main/docs/a.crv');
  assert.equal(page.tab('Code').hasAttribute('data-selected'), false);
});

test('only LF ends a line', async () => {
  const page = await openPage(BLOB, { [RAW]: '- one\r- two' });
  assert.equal(page.preview().querySelectorAll('li').length, 1);
  const crlf = await openPage(BLOB, { [RAW]: '= A\r\n\r\n- one\r\n- two\r\n' });
  assert.equal(crlf.preview().querySelectorAll('li').length, 2);
  assert.deepEqual(crlf.preview().textContent.includes('\r'), false);
});

test('a failed render falls back to Code and reports the error once', async () => {
  const page = await openPage('https://github.com/o/r/blob/main/docs/b.txt', { [RAW]: '= Title' });
  const attach = page.window.Element.prototype.attachShadow;
  page.window.Element.prototype.attachShadow = () => { throw new Error('render failed'); };
  await page.go('/o/r/blob/main/docs/a.crv');
  await page.go('/o/r/blob/main/docs/a.crv');
  assert.deepEqual(page.errors.map(error => error.message), ['render failed']);
  assert.deepEqual(selected(page.tab('Preview')), [false, 'false']);
  assert.deepEqual(selected(page.tab('Code')), [true, 'true']);
  assert.equal(page.document.getElementById('code').style.display, '');
  page.window.Element.prototype.attachShadow = attach;
  page.tab('Preview').querySelector('button').click();
  assert.equal(page.preview().textContent.trim(), 'Title');
});
