import test from 'node:test';
import assert from 'node:assert/strict';
import { readsDeclaredVersion } from '../src/version.js';

for (const [label, source, expected] of [
  ['no declaration', '= Title\n', true],
  ['the current version', '---\ncarve: 0.2\n---\n\na\n', true],
  ['a patch of the current version', '---\ntitle: x\ncarve: 0.2.7\n---\n\na\n', true],
  ['an older version', '---\ncarve: 0.1\n---\n\na\n', false],
  ['an older version under the 0.1 key', '---\ncarve-version: "0.1.13"\n---\n\na\n', false],
  ['an older version in TOML', '---toml\ncarve = "0.1"\n---\n\na\n', false],
  ['an older version in compact JSON', '---json\n{"carve":"0.1"}\n---\n\na\n', false],
  ['a key inside a YAML block scalar', '---\nnote: |\n  carve: 0.1\n---\n\na\n', true],
  ['a key inside a TOML table', '---toml\n[x]\ncarve = "0.1"\n---\n\na\n', true],
  ['a newer version', '---\ncarve: 0.3\n---\n\na\n', false],
  ['a 0.1 stamp comment', 'a\n\n%% carve-version: 0.1; generated-by: carve-js 0.1.0\n', false],
  ['a 0.1 stamp block', 'a\n\n%%%\ncarve-version: 0.1\ngenerated-by: carve-js 0.1.17\n%%%\n', false],
  ['a stamp comment before more content', '%% carve-version: 0.1\n\na\n', true],
  ['frontmatter over a stamp', '---\ncarve: 0.2\n---\n\na\n\n%% carve-version: 0.1\n', true],
  ['a value that is not a version', '---\ncarve: latest\n---\n\na\n', true],
  ['a key shown in a code block', '```yaml\ncarve: 0.1\n```\n', true],
]) {
  test(`${label}: ${expected ? 'read' : 'left alone'}`, () => assert.equal(readsDeclaredVersion(source), expected));
}
