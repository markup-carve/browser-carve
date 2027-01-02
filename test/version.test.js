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
  ['metadata after a blank line', '\n---yaml\ncarve: 0.1\n---\n\na\n', true],
  ['metadata after a blank line and attributes', '\n{#x}\n---yaml\ncarve: 0.1\n---\n\na\n', true],
  ['later metadata before a stamp', '\n---yaml\ncarve: 0.2\n---\n\na\n\n%% carve-version: 0.1\n', false],
  ['frontmatter with attributes on line 1', '{#x}\n---yaml\ncarve: 0.1\n---\n\na\n', false],
  ['an indented top-level YAML key', '---\n  carve: 0.1\n---\n\na\n', false],
  ['an indented YAML key after a comment and a sibling', '---\n# note\n\n  title: x\n  "carve": 0.1\n---\n\na\n', false],
  ['a nested YAML key', '---\nmeta:\n  carve: 0.1\n---\n\na\n', true],
  ['a nested key below an indented YAML key', '---\n  meta:\n    carve: 0.1\n---\n\na\n', true],
  ['an indented top-level TOML key', '---toml\n  carve = "0.1"\n---\n\na\n', false],
  ['a TOML key indented unlike its sibling', '---toml\ntitle = "x"\n  carve = "0.1"\n---\n\na\n', false],
  ['an indented key inside a TOML table', '---toml\n  [x]\n  carve = "0.1"\n---\n\na\n', true],
  ['a line inside a TOML multi-line string', '---toml\nnote = """\n  carve = "0.1"\n"""\n---\n\na\n', true],
  ['a line inside a TOML multi-line literal string', "---toml\nnote = '''\n  carve = \"0.1\"\n'''\n---\n\na\n", true],
  ['a TOML key after a multi-line string with a bracket', '---toml\nnote = """\n[x]\n"""\ncarve = "0.1"\n---\n\na\n', false],
  ['a key inside a TOML inline table before the root key', '---toml\nmeta = {\n  carve = "0.1", x = "}"\n}\ncarve = "0.2"\n---\n\na\n', true],
  ['an indented root key after a TOML inline table', '---toml\nmeta = {\n  carve = "0.2"\n}\n  carve = "0.1"\n---\n\na\n', false],
  ['an older version in a YAML flow mapping', '---\n{carve: "0.1", title: Draft}\n---\n\na\n', false],
  ['an older version later in a YAML flow mapping', '---\n# note\n{ title: "a, carve: 0.2", tags: [a, b],\n  # carve: 0.2\n  "carve-version":0.1 }\n---\n\na\n', false],
  ['the current version in a YAML flow mapping', '---\n{carve: 0.2}\n---\n\na\n', true],
  ['a nested key in a YAML flow mapping', '---\n{meta: {carve: 0.1}, x: [carve: 0.1]}\n---\n\na\n', true],
  ['text in a YAML flow mapping', "---\n{title: it's carve: 0.1, note: 'x, carve: 0.1'}\n---\n\na\n", true],
  ['a flow version behind a comment', '---\n{carve: # note\n  "0.1", title: x}\n---\n\na\n', false],
  ['a flow version in a comment before the value', '---\n{carve: # formerly 0.1\n  latest}\n---\n\na\n', true],
  ['a flow version with a tag at the colon', '---\n{"carve":!!str 0.1}\n---\n\na\n', false],
  ['a flow version with a tag', '---\n{carve: !!str 0.1}\n---\n\na\n', false],
  ['a number behind an empty flow version with an anchor', '---\n{"carve":&empty,weight: 0.1}\n---\n\na\n', true],
  ['a numeric key behind an empty flow version', '---\n{carve: &empty, 0.1: x}\n---\n\na\n', true],
  ['a flow version with a verbatim tag', '---\n{carve: !<tag:yaml.org,2002:str> 0.1}\n---\n\na\n', false],
  ['a flow mapping with a tag', '---\n!!map {carve: 0.1}\n---\n\na\n', false],
  ['a key inside an indented YAML flow mapping', '---\n  {meta: {\n  carve: 0.1\n  }}\n---\n\na\n', true],
  ['a YAML key below an indented anchor', '---\n  &doc\ncarve: 0.1\n---\n\na\n', false],
  ['a TOML key between comments with triple quotes', '---toml\n# """\ncarve = "0.1"\n# """\n---\n\na\n', false],
]) {
  test(`${label}: ${expected ? 'read' : 'left alone'}`, () => assert.equal(readsDeclaredVersion(source), expected));
}

test('repeated YAML properties before a value that is no version take linear time', () => {
  for (const property of ['!<x> ', '!x ', '&x ', '!<x ', '# !<x>\n']) {
    const start = performance.now();
    assert.equal(readsDeclaredVersion(`---\n{carve: ${property.repeat(5000)}latest}\n---\n\na\n`), true);
    assert.ok(performance.now() - start < 2000, property);
  }
});
