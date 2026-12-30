import { parseBlobUrl } from './page.js';
import { tokenize, colorText, colored, clearHighlights } from './highlight.js';
import { colorCode, renderPreview, setTheme } from './preview.js';
import { readsDeclaredVersion } from './version.js';

const CONTROL = 'ul[aria-label="File view"]';
// Not an attribute: GitHub restores cloned controls, which keep attributes but lose listeners.
const bound = new WeakSet();
let view = null;
// Kept until the visitor leaves the file: a branch URL can name other contents by the next visit.
let loaded = null;

/** The request for the source, which is null when it declares a Carve version this engine does not read. */
function fetchSource(url) {
  if (!loaded) {
    const request = { url };
    request.source = fetch(url).then(response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.text();
    }).then(text => text.replace(/\r\n/g, '\n')).then(source => (readsDeclaredVersion(source) ? source : null));
    request.source.catch(() => { if (loaded === request) loaded = null; });
    loaded = request;
  }
  return loaded;
}

function tokensByLine(source) {
  const lines = source.split('\n').map(() => []);
  let line = 0;
  let begin = 0;
  let end = source.indexOf('\n');
  for (const token of tokenize(source)) {
    let { start } = token;
    while (start < token.end) {
      while (end !== -1 && start > end) { line++; begin = end + 1; end = source.indexOf('\n', begin); }
      const stop = end === -1 ? token.end : Math.min(token.end, end);
      if (stop > start) lines[line].push({ start: start - begin, end: stop - begin, scope: token.scope });
      start = stop + 1;
    }
  }
  return lines;
}

function colorLines(lines) {
  for (const element of document.querySelectorAll('.react-code-lines [id^="LC"]')) {
    const tokens = lines[Number(element.id.slice(2)) - 1];
    // React replaces text nodes and reuses elements for other lines; both drop the ranges.
    const last = colored.get(element);
    const now = { node: element.firstChild, id: element.id, text: element.textContent };
    if (!tokens || (last?.node === now.node && last.id === now.id && last.text === now.text)) continue;
    colorText(element, tokens);
    colored.set(element, now);
  }
}

function clearLines() {
  for (const element of document.querySelectorAll('.react-code-lines [id^="LC"]')) clearHighlights(element);
}

// GitHub lays a transparent textarea over the code, so everything in the section has to go.
function codeSection() {
  const lines = document.querySelector('.react-code-file-contents');
  return [...lines?.closest('section')?.children ?? []].find(child => child.contains(lines));
}

function previewButton(control) {
  const existing = control.querySelector('[data-carve-tab]');
  if (existing) return existing;
  const item = control.querySelector('li')?.cloneNode(true);
  const label = item?.querySelector('[data-text]');
  if (!label) return null;
  item.dataset.carveTab = '';
  label.textContent = label.dataset.text = 'Preview';
  const button = item.querySelector('button');
  for (const name of [...button.getAttributeNames()]) if (name.startsWith('data-telemetry')) button.removeAttribute(name);
  control.prepend(item);
  return item;
}

function markSelected(item, selected) {
  item.querySelector('button').setAttribute('aria-pressed', String(selected));
  item.toggleAttribute('data-selected', selected);
}

function isCurrent({ rawUrl }) {
  return parseBlobUrl(location.href)?.rawUrl === rawUrl;
}

/** Compiling the grammars can block the page for seconds, so the browser paints the content first. */
function colorAfterPaint() {
  const opened = view;
  if (opened.coloring) return;
  opened.coloring = true;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    opened.coloring = false;
    // GitHub shows the next file before the scan that closes this view.
    if (view !== opened || !isCurrent(opened.page)) return;
    if (opened.preview && opened.coloredPreview !== opened.preview) {
      opened.coloredPreview = opened.preview;
      colorCode(opened.preview);
    }
    opened.lines ??= tokensByLine(opened.source);
    colorLines(opened.lines);
  }));
}

function select(active) {
  view.active = active;
  apply();
}

function apply() {
  const control = document.querySelector(CONTROL);
  const code = codeSection();
  if (!control || !code) return;
  const tab = previewButton(control);
  if (!tab) return;
  if (!bound.has(control)) {
    bound.add(control);
    control.addEventListener('click', event => {
      if (!view || !event.target.closest('button')) return;
      const preview = event.target.closest('[data-carve-tab]') !== null;
      if (preview) event.stopPropagation();
      select(preview);
    });
  }
  if (view.active && !view.preview) {
    try { view.preview = renderPreview(view.source, view.page); } catch (error) {
      view.active = false;
      console.error(error);
    }
  }
  const codeTab = [...control.children].find(item => item !== tab);
  if (tab.hasAttribute('data-selected') !== view.active || codeTab.hasAttribute('data-selected') === view.active) {
    markSelected(tab, view.active);
    markSelected(codeTab, !view.active);
  }
  if (view.active) {
    setTheme(view.preview);
    if (code.nextSibling !== view.preview) code.after(view.preview);
    code.style.display = 'none';
  } else {
    view.preview?.remove();
    code.style.removeProperty('display');
  }
  if (view.lines) colorLines(view.lines);
  if (!view.lines || view.coloredPreview !== view.preview) colorAfterPaint();
}

function teardown() {
  view?.preview?.remove();
  const tab = document.querySelector('[data-carve-tab]');
  const others = [...tab?.parentElement.children ?? []].filter(item => item !== tab);
  if (others.length && !others.some(item => item.hasAttribute('data-selected'))) markSelected(others[0], true);
  tab?.remove();
  clearLines();
  codeSection()?.style.removeProperty('display');
  view = null;
}

function asksForSource(url) {
  const { hash, searchParams } = new URL(url);
  return /^#L\d/.test(hash) || searchParams.get('plain') === '1';
}

export async function updateBlobView(url) {
  const page = parseBlobUrl(url);
  if (view && view.page.rawUrl !== page?.rawUrl) teardown();
  if (loaded && loaded.url !== page?.rawUrl) loaded = null;
  if (!page) return;
  if (!view) {
    const request = fetchSource(page.rawUrl);
    let source;
    try { source = await request.source; } catch { return; }
    if (source === null || view || loaded !== request) return;
    if (!isCurrent(page)) return;
    view = {
      url,
      page: { ...page, blobUrl: url },
      source,
      lines: null,
      active: !asksForSource(url),
      preview: null,
      coloredPreview: null,
      coloring: false,
    };
  } else if (view.url !== url) {
    view.url = url;
    if (asksForSource(url)) view.active = false;
  }
  apply();
}
