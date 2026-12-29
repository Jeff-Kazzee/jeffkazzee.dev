import { A2A_ENDPOINT, MCP_ENDPOINT } from '../src/data/agent-surface.mjs';
import { twinUrl } from '../src/lib/agent-answers.mjs';
import { handleA2a } from '../src/lib/a2a-server.mjs';
import { handleMcp } from '../src/lib/mcp-server.mjs';
import { applyPolicy, HTML, isApiPath, legacyRedirect, MARKDOWN, PLAIN, REVALIDATE, wwwRedirect } from './http-policy.mjs';
import { createWritingHandler } from './writing.mjs';

const writingPages = new Set(['/blog', '/blog/']);
const writingApiPaths = new Set(['/api/writing', '/api/writing/']);
const directFiles = /^\/(?:_astro(?:\/|$)|images\/|favicon|\.well-known\/|api\/)|\.[^/]+$/i;
const isDirectFile = pathname => pathname === '/api' || directFiles.test(pathname);

function assetUrl(origin, pathname) {
  const url = new URL(origin);
  url.pathname = pathname;
  return url;
}

function assetReader(assets, origin) {
  return target => {
    const url = new URL(target);
    if (url.origin !== origin) throw new Error('Asset read must stay on this site');
    return assets.fetch(new Request(url));
  };
}

async function negotiate(request, url, read) {
  const accept = request.headers.get('accept')?.toLowerCase();
  if (request.method !== 'GET' || !accept?.includes('text/markdown') || accept.includes('text/html') || isDirectFile(url.pathname)) return null;
  const target = twinUrl(url.pathname, url.origin);
  if (!target) return null;
  const asset = await read(target);
  if (!asset.ok) return null;
  const text = await asset.text();
  return new Response(text, {
    headers: { 'content-type': MARKDOWN, 'cache-control': REVALIDATE, 'x-markdown-tokens': String(Math.ceil(text.length / 4)) },
  });
}

async function serveStatic(request, url, assets, read) {
  const { pathname } = url;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
  }
  const fetchFile = (path) => assets.fetch(new Request(assetUrl(url.origin, path), request));
  const indexPath = `${pathname.replace(/\/+$/, '')}/index.html`;
  let asset = await fetchFile(pathname.endsWith('/') && !isDirectFile(pathname) ? indexPath : pathname);
  if (asset.status === 404 && !pathname.endsWith('/') && !isDirectFile(pathname)) asset = await fetchFile(indexPath);
  if (asset.status !== 404) return asset;

  const accept = request.headers.get('accept');
  if (isApiPath(pathname)) {
    // Vercel checks for lowercase "json" before HTML, regardless of q-value.
    if (accept?.includes('json')) {
      const body = request.method === 'HEAD' ? null : '{"error": {"code": "404", "message": "The page could not be found"}}';
      return new Response(body, { status: 404, headers: { 'content-type': 'application/json' } });
    }
    if (!accept?.includes('text/html')) {
      return new Response('Not Found', { status: 404, headers: { 'content-type': PLAIN } });
    }
  }
  const notFound = request.method === 'HEAD' ? null : await read(assetUrl(url.origin, '/404.html'));
  return new Response(notFound?.ok ? notFound.body : request.method === 'HEAD' ? null : 'Not Found', {
    status: 404,
    headers: { 'content-type': notFound?.ok || request.method === 'HEAD' ? HTML : PLAIN },
  });
}

export function createWorker(options = {}) {
  const writing = createWritingHandler(options);
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      const { pathname } = url;
      const head = request.method === 'HEAD';
      const writingPage = writingPages.has(pathname);
      const apex = wwwRedirect(url, request);
      if (apex) return applyPolicy(pathname, apex, { head });
      const hop = legacyRedirect(url, request);
      // Redirects never sent the static CORS wildcard, so keep it off.
      if (hop) return applyPolicy(pathname, hop, { head, defaultCors: false });
      const read = assetReader(env.ASSETS, url.origin);
      let response;
      if (pathname === MCP_ENDPOINT) response = await handleMcp(request, url.origin, read);
      else if (pathname === A2A_ENDPOINT) response = await handleA2a(request, url.origin, read);
      else {
        const negotiated = await negotiate(request, url, read);
        // Vercel does not add the static wildcard to negotiated Markdown.
        if (negotiated) return applyPolicy(pathname, negotiated, { defaultCors: false });
        response = writingPage || writingApiPaths.has(pathname)
          ? await writing(request, env, ctx, read)
          : await serveStatic(request, url, env.ASSETS, read);
      }
      const bareApiNotFound = pathname === '/api' && response.status === 404;
      return applyPolicy(pathname, response, { head, defaultCors: !bareApiNotFound && !(writingPage && response.ok) });
    },
  };
}

export default createWorker();
