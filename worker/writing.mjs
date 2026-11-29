import { createWritingPage } from '../src/lib/writing-page.mjs';
import { HTML, PLAIN, REVALIDATE } from './http-policy.mjs';

const FRESH_MS = 300_000;
const STALE_MS = 60_000;
const FALLBACK_MS = 30_000;

function render(result, head) {
  return new Response(head ? null : result.html, {
    headers: { 'content-type': HTML, 'cache-control': REVALIDATE, 'x-writing-source': result.fresh ? 'live-feed' : 'fallback' },
  });
}

export function createWritingHandler({ now = Date.now, fetchImpl = fetch, cache: testCache } = {}) {
  let page;
  const refreshes = new Map();

  async function loadPage(origin, read) {
    page ??= (async () => {
      const [template, content] = await Promise.all([
        read(new URL('/blog/index.html', origin)), read(new URL('/api/content.json', origin)),
      ]);
      if (!template.ok || !content.ok) throw new Error('Writing assets are missing');
      const [html, { posts }] = await Promise.all([template.text(), content.json()]);
      if (!Array.isArray(posts)) throw new Error('Missing Writing posts');
      return createWritingPage({ template: html, localPosts: posts, fetchImpl, now });
    })().catch(error => { page = undefined; throw error; });
    return page;
  }

  async function match(cache, key) {
    try {
      const hit = await cache.match(key);
      if (!hit) return null;
      const storedAt = hit.headers.get('x-writing-stored-at');
      const source = hit.headers.get('x-writing-source');
      if (storedAt === null || !Number.isFinite(Number(storedAt)) || !['live-feed', 'fallback'].includes(source)) return null;
      const fresh = source === 'live-feed';
      const age = Math.max(0, now() - Number(storedAt));
      if (age >= (fresh ? FRESH_MS + STALE_MS : FALLBACK_MS)) return null;
      return { html: await hit.text(), fresh, stale: fresh && age >= FRESH_MS };
    } catch {
      return null; // Cache outages must not turn a good page into an error.
    }
  }

  function refresh(cache, key, origin, read, stale) {
    let pending = refreshes.get(key.url);
    if (pending) return pending;
    pending = (async () => {
      const renderPage = await loadPage(origin, read);
      let result = await renderPage();
      // A different isolate may be refreshing this key with no warm feed state.
      if (!result.fresh && stale) result = { html: stale.html, fresh: false };
      const ttl = (result.fresh ? FRESH_MS + STALE_MS : FALLBACK_MS) / 1000;
      try {
        await cache.put(key, new Response(result.html, { headers: {
          'content-type': HTML, 'cache-control': `public, max-age=${ttl}`,
          'x-writing-source': result.fresh ? 'live-feed' : 'fallback', 'x-writing-stored-at': String(now()),
        } }));
      } catch {
        // Still return the rendered page if the cache rejected the write.
      }
      return result;
    })().finally(() => refreshes.delete(key.url));
    refreshes.set(key.url, pending);
    return pending;
  }

  return async (request, env, ctx, read) => {
    const head = request.method === 'HEAD';
    if (!head && request.method !== 'GET') return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });
    const origin = new URL(request.url).origin;
    const version = env.WORKER_VERSION?.id;
    const cache = version && (testCache ?? globalThis.caches?.default);
    try {
      if (cache) {
        // Only this renderer uses the key. Markdown and RPC never enter it.
        // The aliases and queries share a body; path-specific headers are applied after reading it.
        const key = new Request(new URL(`/.worker-cache/writing/${encodeURIComponent(version)}`, origin));
        const hit = await match(cache, key);
        if (hit) {
          if (hit.stale && !head && ctx) ctx.waitUntil(refresh(cache, key, origin, read, hit).catch(() => {}));
          return render(hit, head);
        }
        if (!head) return render(await refresh(cache, key, origin, read), false);
      }
      const renderPage = await loadPage(origin, read);
      return render(await renderPage(), head);
    } catch {
      return new Response(head ? null : 'Writing is temporarily unavailable\n', { status: 503, headers: { 'content-type': PLAIN, 'cache-control': 'no-store' } });
    }
  };
}
