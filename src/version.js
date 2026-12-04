import { parse, SPEC_VERSION } from '@markup-carve/carve';

const KEY = /^[ \t]*["']?(?:carve|carve-version)["']?[ \t]*[:=][ \t]*["']?(\d+)(?:\.(\d+))?/m;
// Written by `carve fmt --stamp` in 0.1. 0.2 reads it as an ordinary comment.
const STAMP = /^\s*carve-version:[ \t]*(\d+)(?:\.(\d+))?/;

/** Whether this engine reads the Carve version `source` declares. No declaration counts as yes. */
export function readsDeclaredVersion(source) {
  if (!/carve(?:-version)?["']?[ \t]*[:=]/.test(source)) return true;
  const blocks = parse(source).children;
  const declared = (blocks[0]?.type === 'frontmatter' && blocks[0].value.match(KEY))
    || blocks.filter(block => block.type === 'comment').map(block => block.value.match(STAMP)).find(Boolean);
  if (!declared) return true;
  // Before 1.0 a minor version can change what a document means.
  return `${Number(declared[1])}.${Number(declared[2] ?? 0)}` === SPEC_VERSION.version;
}
