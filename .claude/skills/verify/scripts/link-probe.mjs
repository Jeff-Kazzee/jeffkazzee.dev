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

const is5xx = (status) => typeof status === 'number' && status >= 500 && status < 600;
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// One round: HEAD first, then GET when HEAD fails. The status number or "network <code>",
// and the Retry-After header of the response that decided it.
async function once(url, fetch) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(12000) });
      res.body?.cancel();
      if (method === 'HEAD' && res.status >= 400) continue;
      return { status: res.status, retryAfter: res.headers?.get('retry-after') };
    } catch (error) {
      if (method === 'GET') return { status: `network ${error.cause?.code ?? error.name}` };
    }
  }
}

// A 5xx gets up to four rounds, so a burst GitHub throttles does not fail A8
// and a link that is really down still does. The wait is Retry-After in seconds
// when the server sends it, else 1 s, 2 s, then 4 s, never more than 10 s.
// GitHub's 503s seen from the Linveo server cleared within a few seconds.
export async function probe(url, { fetch = globalThis.fetch, sleep = pause, rounds = 4 } = {}) {
  for (let round = 1; ; round++) {
    const { status, retryAfter } = await once(url, fetch);
    if (!is5xx(status) || round === rounds) return status;
    const seconds = Number(retryAfter);
    const wait = retryAfter && Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : 1000 * 2 ** (round - 1);
    await sleep(Math.min(wait, 10000));
  }
}

// [url, status] for every url, in input order. github.com gets one request at a
// time, because it answers a parallel burst from a CI runner with 503. Other
// hosts share a pool of six, running alongside it.
export async function probeAll(urls, options = {}) {
  const gh = (url) => new URL(url).hostname === 'github.com';
  const check = async (url) => [url, await probe(url, options)];
  const [serial, parallel] = await Promise.all([
    pool(urls.filter(gh), 1, check),
    pool(urls.filter((url) => !gh(url)), 6, check),
  ]);
  const found = new Map([...serial, ...parallel]);
  return urls.map((url) => [url, found.get(url)]);
}
