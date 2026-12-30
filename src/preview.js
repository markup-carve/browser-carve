import { render } from '@markup-carve/carve';
import carveCss from './styles.js';
import { sanitizeHtml } from './sanitize.js';
import { parseUrl, resolveUrl } from './page.js';
import { classRules, highlightMarkup } from './highlight.js';
import highlightCss from './highlight.css';

export function theme() {
  const html = document.documentElement;
  const mode = html.dataset.colorMode || 'auto';
  const selected = mode === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? html.dataset.darkTheme : html.dataset.lightTheme) : html.dataset[mode === 'dark' ? 'darkTheme' : 'lightTheme'];
  return mode === 'dark' || (mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) || selected?.startsWith('dark') ? 'dark' : 'light';
}

function decodeFragment(id) {
  try { return decodeURIComponent(id); } catch { return id; }
}

export function renderPreview(source, page) {
  const host = document.createElement('div');
  host.dataset.carvePreview = '';
  host.style.cssText = 'contain:layout paint;display:block;position:relative;overflow:auto;padding:24px;';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `${carveCss}\n:host{display:block;color:var(--carve-ink)} .carve{background:transparent} [id]{scroll-margin-top:100px}\n${classRules(highlightCss)}`;
  shadow.append(style);
  const container = document.createElement('div');
  container.className = 'carve';
  container.innerHTML = sanitizeHtml(render(source));
  for (const input of container.querySelectorAll('input')) {
    if (input.getAttribute('type') !== 'checkbox' || !input.closest('li')) input.remove();
    else input.disabled = true;
  }
  for (const link of container.querySelectorAll('a[href]')) {
    const href = link.getAttribute('href');
    link.setAttribute('href', resolveUrl(href, page.blobUrl, 'link'));
    if (href.startsWith('#')) link.addEventListener('click', event => {
      const id = href.slice(1);
      const target = shadow.getElementById(id) ?? shadow.getElementById(decodeFragment(id));
      if (target) { event.preventDefault(); target.scrollIntoView(); }
    });
  }
  for (const img of container.querySelectorAll('img[src]')) {
    const src = resolveUrl(img.getAttribute('src'), page.blobUrl, 'image');
    const url = parseUrl(src, page.blobUrl);
    if (!['http:', 'https:'].includes(url?.protocol)) { img.replaceWith(document.createTextNode(img.alt || 'Image')); continue; }
    if (url.protocol === 'http:' || !['github.com', 'raw.githubusercontent.com'].includes(url.hostname)) {
      if (img.closest('a')) { img.replaceWith(document.createTextNode(img.alt || src)); continue; }
      const link = document.createElement('a');
      link.href = src;
      link.textContent = img.alt || src;
      img.replaceWith(link);
    } else img.src = src;
  }
  shadow.append(container);
  setTheme(host);
  return host;
}

export function colorCode(host) {
  for (const code of host.shadowRoot.querySelectorAll('pre code')) {
    const language = [...code.classList].map(x => x.replace(/^(language-|lang-)/, '')).find(x => x !== 'hljs');
    const markup = language && highlightMarkup(code.textContent, language);
    if (markup) code.innerHTML = markup;
  }
}

export function setTheme(host) {
  const value = theme();
  if (host.dataset.theme === value) return;
  host.dataset.theme = value;
  host.shadowRoot.querySelector('.carve').dataset.theme = value;
}
