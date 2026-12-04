import DOMPurify from 'dompurify';

const allowedStyle = new Set(['text-align', 'vertical-align', 'list-style']);
export function sanitizeHtml(html, win = window) {
  const purifier = DOMPurify(win);
  purifier.addHook('uponSanitizeAttribute', (_node, data) => {
    if (data.attrName === 'style') {
      data.attrValue = data.attrValue.split(';').map(rule => {
        const at = rule.indexOf(':');
        if (at < 0) return '';
        const name = rule.slice(0, at).trim().toLowerCase();
        const value = rule.slice(at + 1).trim();
        return allowedStyle.has(name) && !/[;{}\\]|url\s*\(|expression\s*\(|@import/i.test(value) ? `${name}: ${value}` : '';
      }).filter(Boolean).join('; ');
      if (!data.attrValue) data.keepAttr = false;
    }
  });
  const clean = purifier.sanitize(html, { SANITIZE_DOM: false, FORBID_TAGS: ['style', 'form', 'iframe', 'object', 'embed', 'button', 'textarea', 'select'], ADD_TAGS: ['input'], ADD_ATTR: ['disabled', 'checked'] });
  purifier.removeAllHooks();
  return clean;
}
