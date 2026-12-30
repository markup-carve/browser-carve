# Carve for GitHub

Carve for GitHub is a browser extension for people reading [Carve](https://markup-carve.github.io/carve/) (`.crv`) files on GitHub. It adds a preview and highlights Carve source and fenced `crv` or `carve` blocks.

## Install

Build the extension with Node.js 22 and npm, or unpack the ZIP from a release:

```sh
npm ci
npm run build
```

In Chrome with Manifest V3 support, open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked**, and select `dist/` or the unpacked release folder. The extension runs on `github.com`.

### Mobile

Mobile browsers cannot load an unpacked extension, so each release also ships the extension as a userscript, `browser-carve.user.js`.

- Android: install [Firefox](https://www.mozilla.org/firefox/browsers/mobile/android/) with the Tampermonkey or Violentmonkey add-on.
- iOS and iPadOS: install the free [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) app and turn it on in Safari's extension settings.

Then open [`browser-carve.user.js` from the latest release](https://github.com/markup-carve/browser-carve/releases/latest/download/browser-carve.user.js) in that browser and confirm the install. If Safari downloads the file instead, move it into the folder the Userscripts app reads in the Files app. The manager updates the script from the same address. `npm run build` writes it to `dist/browser-carve.user.js`.

## Usage

Open a `.crv` file on GitHub. The **Preview** tab opens by default. Choose **Code** to see highlighted source; use a line link or `?plain=1` to open the source directly. A file that declares another Carve version, such as `carve: 0.1`, stays as GitHub shows it.

## Documentation

- [Carve documentation](https://markup-carve.github.io/carve/)
- [Extension behavior, development, privacy, and limits](docs/README.md)
