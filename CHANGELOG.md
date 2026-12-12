# Changelog

## [Unreleased]

## [0.2.1] - 2026-12-12

### Fixes

- Highlight with carve-grammars 0.2.2 and style with carve-css 0.2.1 (#PR).
- Release builds use the published Carve 0.2.1 renderer, keeping previews current with the 0.2.1 language release (#10).

### Improvements

- Highlighted headings and strong text are bold. Extensions, table pipes, deletions, and insertions have distinct colors, and quotes no longer look like comments (#9).
- Releases include `browser-carve.user.js` for mobile browsers using Tampermonkey, Violentmonkey, or the Userscripts app (#8).

## [0.2.0] - 2026-12-04

First release, versioned with the Carve language it reads.

- `.crv` files on GitHub get a Preview tab.
- Carve source is highlighted in the Code view and in fenced `crv` and `carve` blocks.
- A file that declares another Carve version, such as `carve: 0.1`, stays as GitHub shows it (#3).
- The extension shows the Carve logo as its icon (#1).
