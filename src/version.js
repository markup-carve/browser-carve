import { parse, SPEC_VERSION } from '@markup-carve/carve';

const KEY = String.raw`(["']?)(?:carve|carve-version)\1[ \t]*[:=][ \t]*(?=["']?(\d+)(?:\.(\d+))?)`;
const VERSION = /^(\d+)(?:\.(\d+))?/;
// Strings and comments are matched so that a key, bracket or brace inside them does not count.
const TOML_TOKEN = new RegExp(String.raw`^[ \t]*${KEY}|^[ \t]*\[|"""(?:\\[^]|[^\\])*?"""|'''[^]*?'''|"(?:\\.|[^"\\\n])*"|'[^'\n]*'|#.*|[{}]`, 'gm');
// A plain YAML key needs a space behind its colon, a quoted one in a flow mapping does not.
const FLOW_PROPERTY = String.raw`(?:!<[^>\s]*>|(?!!<)[!&][^\s{}[\],]*)(?=\s)`;
const FLOW_GAP = String.raw`(?:\s+(?:#.*(?=\n)|${FLOW_PROPERTY}))*`;
const FLOW_KEY = String.raw`(?:(?:"carve(?:-version)?"|'carve(?:-version)?')\s*:(?:${FLOW_PROPERTY})?${FLOW_GAP}\s*|carve(?:-version)?[ \t]*:${FLOW_GAP}\s+)(?=["']?(\d+)(?:\.(\d+))?)`;
const FLOW_TOKEN = new RegExp(String.raw`${FLOW_KEY}|"(?:\\[^]|[^"\\])*"|'(?:''|[^'])*'|#.*|[{}[\],:]|[^\s{}[\],:][^\s{}[\],]*`, 'g');
// `carve fmt --stamp` in 0.1 ends the file with it. 0.2 reads it as an ordinary comment.
const STAMP = /^\s*carve-version:[ \t]*(\d+)(?:\.(\d+))?/;

function frontmatterVersion({ format, value }) {
  if (format === 'json') {
    try {
      const data = JSON.parse(value);
      return String(data.carve ?? data['carve-version'] ?? '').match(VERSION)?.slice(1);
    } catch { return undefined; }
  }
  return (format === 'toml' ? tomlVersion : yamlVersion)(value);
}

function tomlVersion(value) {
  let depth = 0;
  for (const [text, , major, minor] of value.matchAll(TOML_TOKEN)) {
    if (text === '{') depth++;
    else if (text === '}') depth--;
    else if (major && !depth) return [major, minor];
    // Keys below a table header belong to that table.
    else if (/^[ \t]*\[$/.test(text)) return undefined;
  }
}

/** The version in a flow mapping that is the whole metadata, such as `{carve: "0.1", title: Draft}`. */
function flowVersion(value) {
  let depth = 0;
  let opensEntry = false;
  for (const [text, major, minor] of value.matchAll(FLOW_TOKEN)) {
    if (text.startsWith('#')) continue;
    if (major && depth === 1 && opensEntry) return [major, minor];
    if (text === '{' || text === '[') depth++;
    if ((text === '}' || text === ']') && --depth === 0) return undefined;
    opensEntry = depth === 1 && (text === '{' || text === ',');
  }
}

function yamlVersion(value) {
  const flow = value.match(/^(?:[ \t]*(?:#.*)?\n)*[ \t]*(?:[&!]\S*\s+)*(?=\{)/);
  if (flow) return flowVersion(value.slice(flow[0].length));
  // Without a line at column 0, a plain first entry sets the indentation of the top level.
  const [, space, first] = value.match(/^([ \t]*)([^\s#])/m) ?? [];
  const indent = /^[^\s#]/m.test(value) || '{[&!?-'.includes(first) ? '' : space;
  return value.match(new RegExp(`^${indent}${KEY}`, 'm'))?.slice(2);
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
