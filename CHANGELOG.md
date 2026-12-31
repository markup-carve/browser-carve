# Changelog

## [Unreleased]

## [0.2.2] - 2026-12-31

### Fixes

- A preview shows its content before code is colored, instead of blocking the page for several seconds first. Code in a language without a grammar logs no error (#18).
- Returning to a file fetches it again, so the preview matches its current contents. Leaving a file selects Code again and removes the source colors (#14).
- A malformed image or link address no longer stops the preview. An external image inside a link becomes text, so a click follows the link. HTTP images are shown as links, and links to headings with a percent sign in their identifier scroll to them (#13).
- The version that a file declares is read from frontmatter on line 1 only, also when the key is indented. Metadata further down no longer hides the preview, and an indented `carve: 0.1` leaves the file as GitHub shows it (#15).
- Highlighted code keeps its colors when GitHub replaces or reinserts it. Coloring source that is split over many text nodes takes linear time (#16).
- Table header, alignment, span and continuation marks have a color, and so do more parts of embedded languages. Code in the preview has the same colors as in the source view (#17).
- The preview and the source colors use Carve 0.2.5, carve-css 0.2.3 and carve-grammars 0.2.11. The first coloring of a document takes less than half the time, and long runs of spaces no longer slow it down (#19, #20).
- A quote that ends in a colon, such as `"Note:"`, gets a closing quotation mark in the preview (#19, #20).

## [0.2.1] - 2026-12-12

### Fixes

- Highlight with carve-grammars 0.2.2 and style with carve-css 0.2.1 (#12).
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
