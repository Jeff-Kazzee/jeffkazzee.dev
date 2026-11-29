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

function retryKey(key, storedAt) {
  // A late failure for an older snapshot must not suppress refresh of a newer one.
  return new Request(`${key.url}/retry/${storedAt ?? 'cold'}`);
}

export function createWritingHandler({ now = Date.now, fetchImpl = fetch, cache: testCache } = {}) {
  let page;
  let localLastGood;
  const refreshes = new Map();

  async function loadPage(origin, read) {
    page ??= (async () => {
      const [template, content] = await Promise.all([
        read(new URL('/blog/index.html', origin)), read(new URL('/api/content.json', origin)),
      ]);
      if (!template.ok || !content.ok) throw new Error('Writing assets are missing');
      const [html, { posts }] = await Promise.all([template.text(), content.json()]);
      if (!Array.isArray(posts)) throw new Error('Missing Writing posts');
      return { template: html, renderPage: createWritingPage({ template: html, localPosts: posts, fetchImpl, now }) };
    })().catch(error => { page = undefined; throw error; });
    return page;
  }

  async function match(cache, key, maxAge) {
    try {
      const hit = await cache.match(key);
      if (!hit) return null;
      const stamp = hit.headers.get('x-writing-stored-at');
      if (stamp === null || !Number.isFinite(Number(stamp))) return null;
      const storedAt = Number(stamp);
      const age = Math.max(0, now() - storedAt);
      if (age >= maxAge) return null;
      return { html: await hit.text(), storedAt, age };
    } catch {
      return null; // Cache outages must not turn a good page into an error.
    }
  }

  async function renderLocal(renderPage) {
    const result = await renderPage();
    if (result.fresh) localLastGood = result.html;
    return result;
  }

  function refresh(cache, key, origin, read, staleAt) {
    let pending = refreshes.get(key.url);
    if (pending) return pending;
    pending = (async () => {
      const { template, renderPage } = await loadPage(origin, read);
      const result = await renderLocal(renderPage);
      // Failure updates only retry state. Keep the original shared bytes and
      // their deadline; a cold fallback record must not republish old warm HTML.
      const entryKey = result.fresh ? key : retryKey(key, staleAt);
      const body = result.fresh ? result.html : staleAt === undefined ? template : null;
      // Keep a snapshot's failure marker for its stale window, even after
      // the shorter retry delay ends. The marker alone cannot serve stale bytes.
      const ttl = (result.fresh ? FRESH_MS + STALE_MS : staleAt === undefined ? FALLBACK_MS : STALE_MS) / 1000;
      try {
        await cache.put(entryKey, new Response(body, { headers: {
          'content-type': HTML, 'cache-control': `public, max-age=${ttl}`,
          'x-writing-stored-at': String(now()),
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
        const hit = await match(cache, key, FRESH_MS + STALE_MS);
        if (hit) {
          if (hit.age < FRESH_MS) return render({ html: hit.html, fresh: true }, head);
          const failure = await match(cache, retryKey(key, hit.storedAt), STALE_MS);
          if ((!failure || failure.age >= FALLBACK_MS) && !head && ctx) {
            ctx.waitUntil(refresh(cache, key, origin, read, hit.storedAt).catch(() => {}));
          }
          return render({ html: hit.html, fresh: !failure }, head);
        }
        const fallback = await match(cache, retryKey(key), FALLBACK_MS);
        // The shared entry suppresses retries, not an isolate's own fallback.
        // A cold reader still gets the built page; warm bytes never enter this key.
        if (fallback) return render({ html: localLastGood ?? fallback.html, fresh: false }, head);
        if (!head) return render(await refresh(cache, key, origin, read), false);
      }
      const { renderPage } = await loadPage(origin, read);
      return render(await renderLocal(renderPage), head);
    } catch {
      return new Response(head ? null : 'Writing is temporarily unavailable\n', { status: 503, headers: { 'content-type': PLAIN, 'cache-control': 'no-store' } });
    }
  };
}
