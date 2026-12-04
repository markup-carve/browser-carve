# Carve for GitHub

Browser extension that shows [Carve](https://github.com/markup-carve/carve) (`.crv`) on github.com:

- `.crv` files get a **Preview** tab next to Code and Blame. It opens by default, as it does for Markdown. A line link (`#L12`) or `?plain=1` opens the source.
- The Code view of `.crv` files is highlighted.
- Fenced `crv` and `carve` blocks are highlighted in READMEs, issues, pull requests and comments.

It reads Carve 0.2. A file or block that declares another version, such as `carve: 0.1` in its frontmatter, stays as GitHub shows it.

## Install

Build it, or unpack the ZIP from a release:

```sh
npm ci
npm run build
```

Then open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select `dist/` (or the unpacked folder).

## Development

```sh
npm test
npm run build
```

After a build, click the reload icon on the extension's card in `chrome://extensions`, then refresh the GitHub tab.

## Privacy

The extension runs on github.com only and asks for no permissions. It fetches the file you are viewing from GitHub and renders it in your browser.

## Limits

- GitHub blocks images from other hosts, so the preview shows them as links.
- Math is shown as TeX source.
- Includes are not expanded.
- Diffs and the Blame view are not highlighted.

## License

[MIT](LICENSE)
