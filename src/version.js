import { parse, SPEC_VERSION } from '@markup-carve/carve';

const KEY = /^(["']?)(?:carve|carve-version)\1[ \t]*[:=][ \t]*["']?(\d+)(?:\.(\d+))?/m;
const VERSION = /^(\d+)(?:\.(\d+))?/;
// Written by `carve fmt --stamp` in 0.1. 0.2 reads it as an ordinary comment.
const STAMP = /^\s*carve-version:[ \t]*(\d+)(?:\.(\d+))?/;

function frontmatterVersion({ format, value }) {
  if (format === 'json') {
    try {
      const data = JSON.parse(value);
      return String(data.carve ?? data['carve-version'] ?? '').match(VERSION)?.slice(1);
    } catch { return undefined; }
  }
  // Keys below a TOML table header belong to that table.
  const top = format === 'toml' ? value.split(/^[ \t]*\[/m)[0] : value;
  return top.match(KEY)?.slice(2);
}

/** Whether this engine reads the Carve version `source` declares. No declaration counts as yes. */
export function readsDeclaredVersion(source) {
  if (!/carve(?:-version)?["']?[ \t]*[:=]/.test(source)) return true;
  const blocks = parse(source).children;
  const declared = (blocks[0]?.type === 'frontmatter' && frontmatterVersion(blocks[0]))
    || blocks.filter(block => block.type === 'comment').map(block => block.value.match(STAMP)?.slice(1)).find(Boolean);
  if (!declared) return true;
  // Before 1.0 a minor version can change what a document means.
  return `${Number(declared[0])}.${Number(declared[1] ?? 0)}` === SPEC_VERSION.version;
}
