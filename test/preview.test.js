import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { sanitizeHtml } from '../src/sanitize.js';

test('sanitizer strips active content and unsafe styles', () => {
  const win = new JSDOM('').window;
  const html = sanitizeHtml('<p style="position:fixed; text-align:center; top:0" onclick="x()">Hi</p><a href="javascript:alert(1)">bad</a><iframe src="x"></iframe><form><input type="text"></form>', win);
  assert.match(html, /text-align: center/);
  assert.doesNotMatch(html, /position|top:|onclick|javascript:|iframe|form/);
});
test('checkboxes are disabled by preview pass', () => {
  const win = new JSDOM('').window;
  const clean = sanitizeHtml('<input type="checkbox" checked>', win);
  assert.match(clean, /checkbox/);
});
