import hljs from 'highlight.js/lib/common';
import carve from '@markup-carve/carve-grammars/highlightjs/carve.mjs';
import { csv, tsv } from '@markup-carve/carve-grammars/highlightjs/delimited.mjs';

hljs.registerLanguage('carve', carve);
hljs.registerLanguage('crv', carve);
hljs.registerLanguage('csv', csv);
hljs.registerLanguage('tsv', tsv);

export const SCOPES = {
  section: 'heading',
  title: 'title', name: 'title',
  keyword: 'keyword', built_in: 'keyword', literal: 'keyword', operator: 'keyword', bullet: 'keyword', punctuation: 'keyword',
  string: 'string', link: 'string', regexp: 'string',
  code: 'number', number: 'number', symbol: 'number', attr: 'number', attribute: 'number', variable: 'number', meta: 'number', property: 'number', 'template-variable': 'number',
  comment: 'comment',
  quote: 'tag', tag: 'tag', 'selector-tag': 'tag', 'selector-pseudo': 'tag', type: 'tag',
  'selector-class': 'number', 'selector-id': 'number', 'selector-attr': 'number', char: 'number',
  doctag: 'keyword', 'template-tag': 'keyword',
  function: 'entity',
  'table-boundary': 'table',
  'table-header': 'table-mark', 'table-alignment': 'table-mark', 'table-continuation': 'table-mark', 'table-operator': 'table-mark', 'table-span': 'table-mark',
  addition: 'addition', deletion: 'deletion',
  // ::highlight() ignores font-style, so emphasis gets a color instead of italics.
  strong: 'strong', emphasis: 'emphasis',
};

/** The rules of highlight.css for markup with hljs classes, which the preview shows. */
export function classRules(css) {
  return css.replace(/::highlight\(carve-([\w-]+)\)/g, (_, color) =>
    `:is(${Object.keys(SCOPES).filter(scope => SCOPES[scope] === color).map(scope => `.hljs-${scope}`).join(',')})`);
}
const scopeName = scope => SCOPES[scope.split(/[ .]/)[0]] ?? null;

export function tokenize(source, language = 'carve') {
  const html = hljs.highlight(source, { language, ignoreIllegals: true }).value;
  const tokens = [];
  const stack = [];
  let offset = 0;
  for (const part of html.matchAll(/<span class="([^"]+)">|<\/span>|&(?:amp|lt|gt|quot|#x27|#39);|[^<&]+|[<&]/g)) {
    const value = part[0];
    if (value.startsWith('<span')) { stack.push(part[1].startsWith('hljs-') ? scopeName(part[1].slice(5)) : null); continue; }
    if (value === '</span>') { stack.pop(); continue; }
    const decoded = value === '&amp;' ? '&' : value === '&lt;' ? '<' : value === '&gt;' ? '>' : value === '&quot;' ? '"' : value === '&#x27;' || value === '&#39;' ? "'" : value;
    const scope = stack.findLast(Boolean);
    if (scope) tokens.push({ start: offset, end: offset + decoded.length, scope });
    offset += decoded.length;
  }
  return tokens;
}

/** What each element showed when it was colored. Clearing its highlights drops the entry. */
export const colored = new WeakMap();
const owned = new Map();
export function colorText(root, tokens, key = root) {
  if (!globalThis.Highlight || !globalThis.CSS?.highlights) return;
  clearHighlights(key);
  const doc = root.ownerDocument;
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let offset = 0;
  while (walker.nextNode()) {
    const node = walker.currentNode;
    nodes.push({ node, start: offset, end: offset + node.length });
    offset += node.length;
  }
  const ranges = [];
  let first = 0;
  for (const token of tokens) {
    while (nodes[first]?.end <= token.start) first++;
    for (let index = first; nodes[index]?.start < token.end; index++) {
      const entry = nodes[index];
      const start = Math.max(token.start, entry.start);
      const end = Math.min(token.end, entry.end);
      if (start >= end) continue;
      const range = doc.createRange();
      range.setStart(entry.node, start - entry.start);
      range.setEnd(entry.node, end - entry.start);
      const name = `carve-${token.scope}`;
      let highlight = CSS.highlights.get(name);
      if (!highlight) { highlight = new Highlight(); CSS.highlights.set(name, highlight); }
      highlight.add(range);
      ranges.push([name, range]);
    }
  }
  owned.set(key, ranges);
}
export function clearHighlights(key) {
  for (const [name, range] of owned.get(key) || []) CSS.highlights.get(name)?.delete(range);
  owned.delete(key);
  colored.delete(key);
}
export function cleanRemovedHighlights() {
  for (const key of owned.keys()) if (!key.isConnected) clearHighlights(key);
}
export function highlightMarkup(code, language) {
  // highlight.js logs an error for a language it does not have.
  return hljs.getLanguage(language) ? hljs.highlight(code, { language, ignoreIllegals: true }).value : null;
}
