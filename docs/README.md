# Carve for GitHub details

## Behavior

The extension adds a **Preview** tab beside Code and Blame for `.crv` files. It opens by default, as it does for Markdown. The Code view of `.crv` files is highlighted. Fenced `crv` and `carve` blocks are highlighted in READMEs, issues, pull requests, and comments.

The extension reads Carve 0.2. A file or block that declares another version, such as `carve: 0.1` in its frontmatter, stays as GitHub shows it. A line link such as `#L12` or `?plain=1` opens the source.

## Development

```sh
npm test
npm run build
```

After a build, click the reload icon on the extension's card in `chrome://extensions`, then refresh the GitHub tab.

The build also writes `dist/browser-carve.user.js`: the same bundle behind a userscript header that takes its version from `manifest.json`. It uses no extension APIs, so it runs unchanged in a userscript manager.

## Privacy

The extension runs on `github.com` only and asks for no permissions. It fetches the file you are viewing from GitHub and renders it in your browser.

## Limits

- GitHub blocks images from other hosts, so the preview shows them as links. Inside a link, such an image becomes its alternative text and the link keeps its target.
- Math is shown as TeX source.
- Includes are not expanded.
- Diffs and the Blame view are not highlighted.
