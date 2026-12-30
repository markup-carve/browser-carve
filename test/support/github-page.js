import { build } from 'esbuild';
import { JSDOM } from 'jsdom';

let bundle;
const bundled = () => bundle ??= build({
  entryPoints: ['src/content.js'], bundle: true, format: 'iife', write: false, loader: { '.css': 'text' },
}).then(result => result.outputFiles[0].text);

const tab = (label, selected) => `<li${selected ? ' data-selected=""' : ''}><button aria-pressed="${selected}"><span data-text="${label}">${label}</span></button></li>`;

/** Runs the extension on a simulated GitHub file page. `files` maps a raw URL to its text and can change later. */
export async function openPage(url, files = {}, body = '', requestAnimationFrame = run => run()) {
  const dom = new JSDOM(`<section><ul aria-label="File view">${tab('Code', true)}${tab('Blame', false)}</ul>
    <div id="code"><div class="react-code-file-contents"><div class="react-code-lines"></div></div></div></section>${body}`,
  { url, runScripts: 'outside-only' });
  const { window } = dom;
  const { document } = window;
  const requests = [];
  const errors = [];
  Object.assign(window, {
    requestAnimationFrame,
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    Highlight: class extends Set {},
    CSS: { highlights: new Map() },
    fetch: async raw => {
      requests.push(raw);
      return { ok: raw in files, status: raw in files ? 200 : 404, text: async () => files[raw] };
    },
  });
  window.console.error = error => errors.push(error);
  const showSource = text => {
    document.querySelector('.react-code-lines').replaceChildren(...text.split('\n').map((line, index) => {
      const element = document.createElement('div');
      element.id = `LC${index + 1}`;
      element.textContent = line;
      return element;
    }));
  };
  const page = {
    window, document, requests, errors, showSource,
    /** Waits until a scan that a DOM change scheduled has run. */
    settle: () => new Promise(resolve => { setTimeout(resolve, 150); }),
    async go(path) {
      window.history.pushState(null, '', path);
      document.body.append(document.createElement('i'));
      await page.settle();
    },
    preview: () => document.querySelector('[data-carve-preview]')?.shadowRoot.querySelector('.carve') ?? null,
    tab: label => [...document.querySelectorAll('ul[aria-label="File view"] > li')].find(item => item.textContent === label),
    highlighted: scope => [...window.CSS.highlights.get(`carve-${scope}`) ?? []].map(String),
  };
  showSource(files[url.replace('/blob/', '/raw/').replace(/[?#].*/, '')] ?? '');
  window.eval(await bundled());
  await page.settle();
  return page;
}
