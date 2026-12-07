import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { userscriptHeader } from '../scripts/userscript.mjs';

test('the userscript header carries the manifest version and matches github.com only', () => {
  const header = userscriptHeader({ name: 'Carve for GitHub', version: '9.8.7' });
  assert.match(header, /^\/\/ ==UserScript==\n/);
  assert.match(header, /\/\/ ==\/UserScript==\n$/);
  assert.match(header, /^\/\/ @version\s+9\.8\.7$/m);
  assert.match(header, /^\/\/ @grant\s+none$/m);
  assert.deepEqual(header.match(/^\/\/ @match\s+.*$/gm), ['// @match       https://github.com/*']);
});

test('the build writes the userscript with the bundle after the header', { skip: !existsSync('dist/browser-carve.user.js') && 'run npm run build first' }, () => {
  const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
  const script = readFileSync('dist/browser-carve.user.js', 'utf8');
  assert.equal(script, userscriptHeader(manifest) + readFileSync('dist/content.js', 'utf8'));
});
