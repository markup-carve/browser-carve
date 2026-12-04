#!/usr/bin/env bash
set -euo pipefail

version="${1:?pass a bare SemVer version}"
if [[ ! "$version" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
  echo "Invalid bare numeric version: $version" >&2
  exit 1
fi
IFS=. read -r major minor patch <<<"$version"
if (( major > 65535 || minor > 65535 || patch > 65535 )); then
  echo "Extension version components must not exceed 65535: $version" >&2
  exit 1
fi

node - "$version" <<'NODE'
const fs = require('node:fs');
const version = process.argv[2];
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const extension = JSON.parse(fs.readFileSync('manifest.json', 'utf8'));
if (manifest.version !== version || extension.version !== version) {
  console.error(`Version mismatch: input=${version}, package=${manifest.version}, extension=${extension.version}`);
  process.exit(1);
}
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8');
const heading = `## [${version}]`;
const lines = changelog.split(/\r?\n/);
const start = lines.findIndex(line => line === heading || line.startsWith(`${heading} - `));
if (start < 0) {
  console.error(`CHANGELOG.md needs a ${heading} section`);
  process.exit(1);
}
const end = lines.findIndex((line, index) => index > start && line.startsWith('## '));
const section = lines.slice(start + 1, end < 0 ? undefined : end).join('\n').trim();
if (!section) {
  console.error(`${heading} is empty`);
  process.exit(1);
}
fs.writeFileSync(process.env.RELEASE_NOTES_PATH || '/dev/null', `${section}\n`);
NODE

previous="$(git describe --tags --abbrev=0 --match '[0-9]*' 2>/dev/null || true)"
if [[ -n "$previous" && "$previous" != "$version" ]]; then
  release_section="$(awk -v heading="## [$version]" '
    $0 == heading || index($0, heading " - ") == 1 {inside=1; next}
    inside && /^## / {exit}
    inside {print}
  ' CHANGELOG.md)"
  while IFS=' ' read -r commit number; do
    [[ -z "$number" ]] && continue
    # Release-process-only commits have no user-facing behavior to describe.
    paths="$(git diff-tree --no-commit-id --name-only -r "$commit")"
    if [[ -n "$paths" ]] && ! grep -Ev '^([.]github/workflows/(release|tag)[.]yml|scripts/(release-gate[.]sh|package-release[.]py)|docs/development[.]md|[.]changelog-exempt)$' <<<"$paths" >/dev/null; then
      continue
    fi
    if grep -Eq "(^|[^0-9])#${number}([^0-9]|$)" <<<"$release_section"; then
      continue
    fi
    if [[ -f .changelog-exempt ]] && grep -Eq "^${number}: .+" .changelog-exempt; then
      continue
    fi
    echo "CHANGELOG.md needs PR #${number} or a reason in .changelog-exempt" >&2
    exit 1
  done < <(git log --first-parent --format='%H %s' "${previous}..HEAD" |
    sed -nE -e 's/^([0-9a-f]+) .*\(#([0-9]+)\)$/\1 \2/p' \
            -e 's/^([0-9a-f]+) Merge pull request #([0-9]+) .*/\1 \2/p')
fi
echo "Release gate passed for $version"
