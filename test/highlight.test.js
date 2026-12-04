import test from 'node:test';
import assert from 'node:assert/strict';
import { tokenize } from '../src/highlight.js';

test('token offsets refer to original source', () => {
  const source = '# A & B\n\n**bold**';
  const tokens = tokenize(source);
  assert.ok(tokens.length > 0);
  for (const token of tokens) {
    assert.ok(token.start >= 0 && token.end <= source.length && token.start < token.end);
  }
  assert.equal(tokens.filter(token => token.scope === 'title').map(token => source.slice(token.start, token.end)).join(''), '# A & B');
});

test('fenced selector excludes unrelated code', async () => {
  const { JSDOM } = await import('jsdom');
  const doc = new JSDOM('<pre lang=\"crv\"><code>A</code></pre><pre lang=\"js\"><code>B</code></pre>').window.document;
  assert.equal(doc.querySelectorAll('pre[lang=\"crv\"] code, pre[lang=\"carve\"] code').length, 1);
});

test('embedded languages do not shift later offsets', () => {
  const source = '---\ntitle: "A & B"\n---\n\n= Heading\n\n```js\nlet a = "<b>";\n```\n\nA *strong* word.\n';
  const strong = tokenize(source).filter(token => token.scope === 'strong');
  assert.equal(source.slice(strong[0].start, strong.at(-1).end), '*strong*');
});
