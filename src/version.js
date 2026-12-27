import { parse, SPEC_VERSION } from '@markup-carve/carve';

const KEY = /^([ \t]*)(["']?)(?:carve|carve-version)\2[ \t]*[:=][ \t]*["']?(\d+)(?:\.(\d+))?/gm;
const VERSION = /^(\d+)(?:\.(\d+))?/;
// Comments and one-line strings are matched too, so that quotes inside them open nothing.
const TOML_TEXT = /"""(?:\\[^]|[^\\])*?"""|'''[^]*?'''|"(?:\\.|[^"\\\n])*"|'[^'\n]*'|#.*/g;
// `carve fmt --stamp` in 0.1 ends the file with it. 0.2 reads it as an ordinary comment.
const STAMP = /^\s*carve-version:[ \t]*(\d+)(?:\.(\d+))?/;

function frontmatterVersion({ format, value }) {
  if (format === 'json') {
    try {
      const data = JSON.parse(value);
      return String(data.carve ?? data['carve-version'] ?? '').match(VERSION)?.slice(1);
    } catch { return undefined; }
  }
  if (format === 'toml') {
    // Keys below a table header belong to that table.
    const plain = /"""|'''/.test(value) ? value.replace(TOML_TEXT, text => (/^(?:"""|''')/.test(text) ? '""' : text)) : value;
    return plain.split(/^[ \t]*\[/m)[0].matchAll(KEY).next().value?.slice(3);
  }
  // The first entry sets the indentation of the top level.
  const indent = value.match(/^([ \t]*)[^\s#]/m)?.[1];
  return [...value.matchAll(KEY)].find(match => match[1] === indent)?.slice(3);
}

/** Whether this engine reads the Carve version `source` declares. No declaration counts as yes. */
export function readsDeclaredVersion(source) {
  if (!/carve(?:-version)?["']?[ \t]*[:=]/.test(source)) return true;
  const blocks = parse(source).children;
  const declared = (blocks[0]?.type === 'frontmatter' && blocks[0].pos.startLine === 1 && frontmatterVersion(blocks[0]))
    || (blocks.at(-1)?.type === 'comment' && blocks.at(-1).value.match(STAMP)?.slice(1));
  if (!declared) return true;
  // Before 1.0 a minor version can change what a document means.
  return `${Number(declared[0])}.${Number(declared[1] ?? 0)}` === SPEC_VERSION.version;
}
