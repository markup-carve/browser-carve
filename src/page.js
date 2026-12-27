export function parseUrl(value, base) {
  try { return new URL(value, base); } catch { return null; }
}

export function parseBlobUrl(url) {
  const parsed = parseUrl(url);
  if (parsed?.origin !== 'https://github.com') return null;
  const match = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+\.crv)$/i);
  if (!match || !match[3].includes('/')) return null;
  const [, owner, repo] = match;
  const blobBase = `${parsed.origin}/${owner}/${repo}/blob/`;
  const rawBase = `${parsed.origin}/${owner}/${repo}/raw/`;
  return { owner, repo, blobBase, rawBase, rawUrl: rawBase + match[3] };
}

export function resolveUrl(value, base, kind) {
  if (!value || value.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith('//')) return value;
  const page = parseBlobUrl(base);
  if (!page) return new URL(value, base).href;
  if (value.startsWith('/')) return value;
  const target = kind === 'image' ? page.rawUrl : base;
  const clean = new URL(target);
  clean.search = '';
  clean.hash = '';
  return parseUrl(value, clean)?.href ?? value;
}
