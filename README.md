# Carve for GitHub

Carve for GitHub is a browser extension for people reading [Carve](https://markup-carve.github.io/carve/) (`.crv`) files on GitHub. It adds a preview and highlights Carve source and fenced `crv` or `carve` blocks.

## Install

Build the extension with Node.js and npm, or unpack the ZIP from a release:

```sh
npm ci
npm run build
```

In Chrome with Manifest V3 support, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select `dist/` or the unpacked release folder. The extension runs on `github.com`.

## Usage

Open a `.crv` file on GitHub. The **Preview** tab opens by default. Choose **Code** to see highlighted source; use a line link or `?plain=1` to open the source directly. A file that declares another Carve version, such as `carve: 0.1`, stays as GitHub shows it.

## Documentation

- [Carve documentation](https://markup-carve.github.io/carve/)
- [Extension behavior, development, privacy, and limits](docs/README.md)

## License

[MIT](LICENSE)
