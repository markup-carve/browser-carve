const REPO = 'https://github.com/markup-carve/browser-carve';

/** The metadata block that lets userscript managers run the bundle on mobile browsers. */
export function userscriptHeader(manifest) {
  const download = `${REPO}/releases/latest/download/browser-carve.user.js`;
  const lines = [
    ['name', manifest.name],
    ['namespace', REPO],
    ['version', manifest.version],
    ['description', 'Preview and highlight Carve (.crv) files on GitHub.'],
    ['homepageURL', REPO],
    ['downloadURL', download],
    ['updateURL', download],
    ['match', 'https://github.com/*'],
    ['run-at', 'document-idle'],
    ['grant', 'none'],
  ].map(([key, value]) => `// @${key.padEnd(12)}${value}`);
  return ['// ==UserScript==', ...lines, '// ==/UserScript==', ''].join('\n');
}
