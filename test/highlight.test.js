import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { classRules, tokenize, SCOPES } from '../src/highlight.js';

test('token offsets refer to original source', () => {
  const source = '# A & B\n\n**bold**';
  const tokens = tokenize(source);
  assert.ok(tokens.length > 0);
  for (const token of tokens) {
    assert.ok(token.start >= 0 && token.end <= source.length && token.start < token.end);
  }
  assert.equal(tokens.filter(token => token.scope === 'heading').map(token => source.slice(token.start, token.end)).join(''), '# A & B');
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

const scoped = (source, scope) => tokenize(source).filter(token => token.scope === scope).map(token => source.slice(token.start, token.end));

test('headings and captions get separate scopes', () => {
  const source = '= Title\n\n![Alt](a.png)\n^ Caption\n';
  assert.deepEqual(scoped(source, 'heading'), ['= Title']);
  assert.ok(scoped(source, 'title').join('').includes('Caption'));
});

test('tables, deletions, extensions and quotes are colored', () => {
  assert.deepEqual(scoped('| a | b |\n|---|---|\n', 'table').join(''), '||||||');
  assert.deepEqual(scoped('|= Change |={>} Count |\n', 'table-mark'), ['=', '=', '>']);
  assert.deepEqual(scoped('A {-gone-} word.\n', 'deletion'), ['{-gone-}']);
  assert.deepEqual(scoped('A :kbd[Ctrl] key.\n', 'entity'), [':kbd[Ctrl]']);
  assert.equal(scoped('> Quoted\n', 'tag').join(''), '> Quoted');
});

test('every grammar scope has a color and every color a rule', () => {
  const grammar = readFileSync(createRequire(import.meta.url).resolve('@markup-carve/carve-grammars/highlightjs/carve.js'), 'utf8');
  const names = new Set([...grammar.matchAll(/className: '([\w-]+)'/g)].map(match => match[1]));
  // Multi-part rules name their scopes in `beginScope: { 1: 'name' }`.
  for (const [, scopes] of grammar.matchAll(/(?:begin|end)Scope: ([^\n]*)/g)) {
    for (const [, name] of scopes.matchAll(/'([\w-]+)[\w. -]*'/g)) names.add(name);
  }
  assert.ok(names.has('table-header'));
  assert.deepEqual([...names].filter(name => !(name in SCOPES)), []);
  const css = readFileSync(new URL('../src/highlight.css', import.meta.url), 'utf8');
  for (const scope of new Set(Object.values(SCOPES))) assert.match(css, new RegExp(`::highlight\\(carve-${scope}\\)`), scope);
  for (const scope of ['heading', 'strong']) assert.match(css, new RegExp(`::highlight\\(carve-${scope}\\)[^}]*text-shadow`), scope);
});

test('the preview colors code by the same rules', () => {
  const css = classRules(readFileSync(new URL('../src/highlight.css', import.meta.url), 'utf8'));
  assert.doesNotMatch(css, /::highlight\(carve/);
  for (const scope of Object.keys(SCOPES)) assert.match(css, new RegExp(`\\.hljs-${scope}[,)]`), scope);
});

test('scopes of embedded languages are colored', () => {
  const css = tokenize('```css\n.a, #b, [c]:hover { }\n```\n').map(token => token.scope);
  assert.ok(['number', 'tag'].every(scope => css.includes(scope)), css.join());
});
