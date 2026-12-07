import { build } from 'esbuild';
import { copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { userscriptHeader } from './scripts/userscript.mjs';

const carveCss = {
  name: 'carve-css',
  setup(b) {
    // The preview lives in a shadow root, where :root matches nothing.
    b.onLoad({ filter: /carve-css\/src\/.*\.css$/ }, async ({ path }) => ({
      contents: (await readFile(path, 'utf8')).replace(/:root((?:\[[^\]]*\]|:not\([^)]*\))*)/g, (_, rest) => (rest ? `:host(${rest})` : ':host')), loader: 'text',
    }));
  },
};
await mkdir('dist', { recursive: true });
await build({
  entryPoints: ['src/content.js'], outfile: 'dist/content.js', bundle: true, format: 'iife', minify: true,
  target: ['chrome120', 'firefox140'], loader: { '.css': 'text' }, plugins: [carveCss],
});
await copyFile('manifest.json', 'dist/manifest.json');
await cp('icons', 'dist/icons', { recursive: true, filter: (path) => !path.endsWith('.svg') });
const manifest = JSON.parse(await readFile('manifest.json', 'utf8'));
await writeFile('dist/browser-carve.user.js', userscriptHeader(manifest) + await readFile('dist/content.js', 'utf8'));
