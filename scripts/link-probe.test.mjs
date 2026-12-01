import test from 'node:test';
import assert from 'node:assert/strict';
import { probe, probeAll } from '../.claude/skills/verify/scripts/link-probe.mjs';

// A fake fetch that answers each URL from a script of statuses, one per request,
// repeating the last one. It records every call so tests can see order and overlap.
function scripted(statuses) {
  const calls = [];
  let open = 0;
  const maxOpen = {};
  const fetch = async (url, { method }) => {
    const host = new URL(url).hostname;
    open++;
    maxOpen[host] = Math.max(maxOpen[host] ?? 0, open);
    calls.push({ url, method });
    await new Promise((r) => setTimeout(r, 1));
    open--;
    const list = statuses[url];
    const n = calls.filter((c) => c.url === url).length;
    const entry = list[Math.min(n, list.length) - 1];
    const [status, retryAfter] = Array.isArray(entry) ? entry : [entry];
    return { status, headers: new Headers(retryAfter == null ? {} : { 'retry-after': String(retryAfter) }), body: null };
  };
  return { fetch, calls, maxOpen };
}
const waits = [];
const sleep = async (ms) => { waits.push(ms); };

test('a 503 that clears on retry is reported as the final status, not a 5xx', async () => {
  const url = 'https://github.com/o/r/blob/sha/README.md';
  // HEAD and GET both 503 on the first round, then HEAD 200.
  const { fetch } = scripted({ [url]: [503, 503, 200] });
  assert.equal(await probe(url, { fetch, sleep }), 200);
});

test('a link that is really down still reports its 5xx after every retry', async () => {
  const url = 'https://down.example/';
  const { fetch, calls } = scripted({ [url]: [503] });
  assert.equal(await probe(url, { fetch, sleep }), 503);
  // Four rounds of HEAD then GET.
  assert.equal(calls.length, 8);
});

test('the wait backs off 1 s, 2 s, 4 s without Retry-After', async () => {
  waits.length = 0;
  const { fetch } = scripted({ 'https://down.example/': [503] });
  await probe('https://down.example/', { fetch, sleep });
  assert.deepEqual(waits, [1000, 2000, 4000]);
});

test('Retry-After seconds set the wait, capped at ten seconds', async () => {
  waits.length = 0;
  const url = 'https://slow.example/';
  const { fetch } = scripted({ [url]: [[503, 2], [503, 2], [503, 60], [503, 60], 200] });
  assert.equal(await probe(url, { fetch, sleep }), 200);
  assert.deepEqual(waits, [2000, 10000]);
});

test('4xx, 999 and network failures are not retried', async () => {
  waits.length = 0;
  for (const status of [404, 999]) {
    const url = `https://s${status}.example/`;
    const { fetch, calls } = scripted({ [url]: [status] });
    assert.equal(await probe(url, { fetch, sleep }), status);
    assert.equal(calls.length, 2);
  }
  let tries = 0;
  const refused = async () => { tries++; throw Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNREFUSED' } }); };
  assert.equal(await probe('https://gone.example/', { fetch: refused, sleep }), 'network ECONNREFUSED');
  assert.equal(tries, 2);
  assert.deepEqual(waits, []);
});

test('github.com links are probed one at a time while other hosts run in parallel', async () => {
  const gh = Array.from({ length: 5 }, (_, i) => `https://github.com/o/r/blob/sha/${i}.md`);
  const other = Array.from({ length: 5 }, (_, i) => `https://site${i}.example/`);
  const urls = [gh[0], other[0], gh[1], other[1], gh[2], other[2], gh[3], other[3], gh[4], other[4]];
  const { fetch, maxOpen } = scripted(Object.fromEntries(urls.map((u) => [u, [200]])));
  const out = await probeAll(urls, { fetch, sleep });
  assert.deepEqual(out, urls.map((u) => [u, 200]), 'results keep input order');
  let ghOpen = 0, ghMax = 0;
  const watch = async (url, init) => {
    const isGh = new URL(url).hostname === 'github.com';
    if (isGh) ghMax = Math.max(ghMax, ++ghOpen);
    try { return await fetch(url, init); } finally { if (isGh) ghOpen--; }
  };
  await probeAll(urls, { fetch: watch, sleep });
  assert.equal(ghMax, 1);
  assert.ok(Object.values(maxOpen).some((n) => n > 1), 'other hosts still overlap');
});
