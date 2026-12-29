import vercel from '../vercel.json' with { type: 'json' };
import { SITE } from '../src/data/agent-surface.mjs';

export const REVALIDATE = 'public, max-age=0, must-revalidate';
export const HTML = 'text/html; charset=utf-8';
export const MARKDOWN = 'text/markdown; charset=utf-8';
export const PLAIN = 'text/plain; charset=utf-8';

// Translate only the route syntax in the checked-in Vercel policy. Anchoring
// prevents, for example, a legacy slug from matching a child of that page.
function routePattern(source) {
  return new RegExp('^' + source.replace(/:slug(?=\()/g, '').replace(/\.(?!\*)/g, '\\.') + '$');
}

const policies = vercel.headers.map(({ source, headers }) => [routePattern(source), headers]);
const wwwHost = 'www.' + new URL(SITE).hostname;
const redirects = vercel.redirects.map(({ source, destination, permanent }) => [routePattern(source), destination, permanent]);

export function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

export function applyPolicy(pathname, response, { head = false, defaultCors = true } = {}) {
  const headers = new Headers(response.headers);
  const apiNotFound = isApiPath(pathname) && response.status === 404;
  const redirect = headers.has('location');
  if (pathname === '/api/content.json' && response.ok) headers.set('content-type', 'application/json; charset=utf-8');
  if (!headers.has('cache-control')) headers.set('cache-control', REVALIDATE);
  // Vercel's public assets also carry this by default. Keep handler preflights.
  if (defaultCors && !headers.has('access-control-allow-origin')) headers.set('access-control-allow-origin', '*');
  for (const [matches, entries] of policies) {
    if (!matches.test(pathname)) continue;
    for (const { key, value } of entries) {
      // A missing API path can end in .md without representing a Markdown file.
      if (apiNotFound && key.toLowerCase() === 'content-type') continue;
      // The type and cache rules describe the file, not an error or a redirect.
      if (response.status >= 400 && key.toLowerCase() === 'cache-control') continue;
      if (redirect && ['content-type', 'cache-control'].includes(key.toLowerCase())) continue;
      if (key.toLowerCase() !== 'vary') headers.set(key, value);
      else {
        const current = (headers.get('vary') ?? '').split(',').map(item => item.trim()).filter(Boolean);
        if (!current.some(item => item === '*' || item.toLowerCase() === value.toLowerCase())) current.push(value);
        headers.set(key, current.join(', '));
      }
    }
  }
  return new Response(head ? null : response.body, { status: response.status, statusText: response.statusText, headers });
}

function escapeAttribute(value) {
  return value.replace(/[&"<>]/g, character => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[character]);
}

export function legacyRedirect(url, request) {
  const match = redirects.find(([pattern]) => pattern.test(url.pathname));
  if (!match) return null;
  const [, destination, permanent] = match;
  return redirectTo(destination + url.search, permanent ? 308 : 307, request);
}

// One address for people and search engines. Agent clients keep the host they
// configured. An open www page may load only its own host's files, including the
// Markdown its read_page tool fetches. /sw.js must stay to update an installed worker.
const staysOnWww = /^\/(?:(?:\.well-known|_astro|_app|home|images)\/|(?:favicon\.svg|sw\.js|.*\.md)$)/;
export function wwwRedirect(url, request) {
  if (url.hostname !== wwwHost || !['GET', 'HEAD'].includes(request.method)) return null;
  if (isApiPath(url.pathname) || staysOnWww.test(url.pathname)) return null;
  return redirectTo(SITE + url.pathname + url.search, 308, request);
}

function redirectTo(location, status, request) {
  const html = request.headers.get('accept')?.includes('text/html');
  const body = html
    ? `<!doctype html>\n<h1>Redirecting (${status})</h1>\nThe document has moved\n<a href="${escapeAttribute(location)}">here</a>\n`
    : 'Redirecting...\n';
  return new Response(request.method === 'HEAD' ? null : body, {
    status,
    headers: { location, 'content-type': html ? 'text/html' : 'text/plain', 'cache-control': REVALIDATE },
  });
}
