import highlightCss from './highlight.css';
import { updateBlobView } from './blob-view.js';
import { tokenize, colorText, cleanRemovedHighlights } from './highlight.js';
import { readsDeclaredVersion } from './version.js';

const style = document.createElement('style');
style.textContent = highlightCss;
style.dataset.carveExtension = '';
document.documentElement.append(style);
const fenced = new WeakMap();
let pending;
function scan() {
  pending = null;
  for (const code of document.querySelectorAll('pre[lang="crv"] code, pre[lang="carve"] code')) {
    const source = code.textContent;
    if (fenced.get(code) === source) continue;
    colorText(code, readsDeclaredVersion(source) ? tokenize(source) : []);
    fenced.set(code, source);
  }
  cleanRemovedHighlights();
  updateBlobView(location.href);
}
const schedule = () => { pending ??= setTimeout(scan, 100); };
const observer = new MutationObserver(records => {
  if (records.every(record => record.target.closest?.('[data-carve-preview], [data-carve-extension]'))) return;
  schedule();
});
observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: false });
new MutationObserver(schedule).observe(document.documentElement, {
  attributeFilter: ['data-color-mode', 'data-light-theme', 'data-dark-theme'],
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', schedule);
window.addEventListener('popstate', scan);
window.addEventListener('hashchange', scan);
scan();
