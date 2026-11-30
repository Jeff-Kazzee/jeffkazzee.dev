// A8's external link probe. checks.mjs calls probeAll with every external URL
// on the built site, and A8 fails on any 5xx this returns.

export const UA = 'jeffkazzee-verify/1 (+https://jeffkazzee.dev/for-agents/)';

export async function pool(items, size, fn) {
  const out = [];
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}

// HEAD first, then GET when HEAD fails. Returns a status number or "network <code>".
export async function probe(url, { fetch = globalThis.fetch } = {}) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(12000) });
      res.body?.cancel();
      if (method === 'HEAD' && res.status >= 400) continue;
      return res.status;
    } catch (error) {
      if (method === 'GET') return `network ${error.cause?.code ?? error.name}`;
    }
  }
}

// [url, status] for every url, in input order.
export async function probeAll(urls, options = {}) {
  return pool(urls, 6, async (url) => [url, await probe(url, options)]);
}
