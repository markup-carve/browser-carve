import highlightCss from './highlight.css';
import { updateBlobView } from './blob-view.js';
import { tokenize, colorText, colored, cleanRemovedHighlights } from './highlight.js';
import { readsDeclaredVersion } from './version.js';

const style = document.createElement('style');
style.textContent = highlightCss;
style.dataset.carveExtension = '';
document.documentElement.append(style);
let pending;
function scan() {
  pending = null;
  for (const code of document.querySelectorAll('pre[lang="crv"] code, pre[lang="carve"] code')) {
    const source = code.textContent;
    if (colored.get(code) === source) continue;
    colorText(code, readsDeclaredVersion(source) ? tokenize(source) : []);
    colored.set(code, source);
  }
  cleanRemovedHighlights();
  updateBlobView(location.href);
}
const schedule = () => { pending ??= setTimeout(scan, 100); };
const observer = new MutationObserver(records => {
  // Replaced text loses its ranges even when it reads the same.
  for (const { target } of records) colored.delete((target.closest ? target : target.parentElement)?.closest('pre code'));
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
