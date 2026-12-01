import assert from 'node:assert/strict';
import test from 'node:test';
import { createWritingHandler } from '../worker/writing.mjs';

const template = '<template id="writing-start"></template>built fallback<template id="writing-end"></template>';
const feed = slug => `<rss><channel><item><title>${slug}</title><link>https://jeffkazzee.substack.com/p/${slug}</link><pubDate>Mon, 09 Nov 2026 12:00:00 GMT</pubDate></item></channel></rss>`;
const base = 'https://local.example';
function harness() {
  let clock = 0, input = 'first', calls = 0, brokenCache = false;
  const store = new Map(), background = [];
  const cache = {
    async match(key) { if (brokenCache) throw new Error('cache unavailable'); return store.get(key.url)?.clone(); },
    async put(key, value) { if (brokenCache) throw new Error('cache unavailable'); store.set(key.url, value.clone()); },
  };
  const read = async url => url.pathname === '/blog/index.html' ? new Response(template) : Response.json({ posts: [] });
  const ctx = { waitUntil: promise => background.push(promise) };
  function newIsolate() {
    const writing = createWritingHandler({ now: () => clock, cache, fetchImpl: async () => {
      calls++;
      return input === false ? new Response('failed', { status: 503 }) : new Response(feed(input));
    } });
    return (path = '/blog/', method = 'GET', revision = 'one') => writing(new Request(base + path, { method }), { WORKER_VERSION: { id: revision } }, ctx, read);
  }
  const drain = async () => Promise.all(background.splice(0));
  return { call: newIsolate(), newIsolate, drain, setClock: t => { clock = t; }, setInput: i => { input = i; }, failCache: () => { brokenCache = true; }, calls: () => calls, store };
}

test('Writing serves fresh and stale HTML, refreshes once, isolates revisions', async () => {
  const h = harness();
  const first = await h.call();
  assert.equal(first.headers.get('x-writing-source'), 'live-feed');
  assert.match(await first.text(), /\/p\/first/);
  h.setInput('second');
  h.setClock(299_999);
  assert.match(await (await h.call('/blog')).text(), /\/p\/first/);
  assert.equal(h.calls(), 1);
  h.setClock(300_001);
  const stale = await Promise.all([h.call(), h.call()]);
  for (const response of stale) assert.match(await response.text(), /\/p\/first/);
  await h.drain();
  assert.equal(h.calls(), 2);
  assert.match(await (await h.call()).text(), /\/p\/second/);
  await (await h.call('/blog/', 'GET', 'two')).text();
  assert.equal(h.store.size, 2);
  h.setClock(660_002);
  h.setInput('third');
  assert.match(await (await h.call()).text(), /\/p\/third/);
});

test('Writing cold/warm errors keep fallback, have a short retry, and tolerate a broken cache', async () => {
  const h = harness();
  h.setInput(false);
  const cold = await h.call();
  assert.equal(cold.headers.get('x-writing-source'), 'fallback');
  assert.equal(await cold.text(), template);
  const head = await h.call('/api/writing', 'HEAD');
  assert.equal(head.headers.get('x-writing-source'), 'fallback');
  assert.equal(await head.text(), '');
  assert.equal((await h.call('/api/writing', 'POST')).headers.get('allow'), 'GET, HEAD');
  assert.equal(h.calls(), 1);
  h.setClock(30_001);
  h.setInput('good');
  assert.match(await (await h.call()).text(), /\/p\/good/);
  h.setClock(330_002);
  h.setInput(false);
  assert.match(await (await h.call()).text(), /\/p\/good/);
  await h.drain();
  const warm = await h.call();
  assert.equal(warm.headers.get('x-writing-source'), 'fallback');
  assert.match(await warm.text(), /\/p\/good/);
  h.failCache();
  h.setClock(360_003);
  h.setInput('recovered');
  assert.match(await (await h.call()).text(), /\/p\/recovered/);
});

test('Writing fails closed when build inputs are missing', async () => {
  let fetched = false;
  const writing = createWritingHandler({ fetchImpl: () => { fetched = true; } });
  const response = await writing(new Request(base + '/blog/'), {}, undefined, async () => new Response('missing', { status: 404 }));
  assert.equal(response.status, 503);
  assert.equal(fetched, false);
});

test('Repeated 503s in a cold isolate cannot replace shared last-good HTML before its original expiry', async t => {
  const h = harness();
  const cold = h.newIsolate();
  h.setClock(1);
  const live = await h.call();
  const lastGood = await live.text();
  assert.equal(live.headers.get('x-writing-source'), 'live-feed');
  assert.match(lastGood, /\/p\/first/);
  const [sharedKey, sharedEntry] = [...h.store][0];

  h.setInput(false);
  h.setClock(300_002);
  assert.equal(await (await cold()).text(), lastGood);
  await h.drain();
  assert.equal(h.calls(), 2, 'first 503 from cold isolate');
  h.setClock(300_003);
  const duringFirstBackoff = await cold();
  assert.equal(duringFirstBackoff.headers.get('x-writing-source'), 'fallback');
  assert.equal(await duringFirstBackoff.text(), lastGood);
  await h.drain();
  assert.equal(h.calls(), 2, 'no retry during first backoff');

  h.setClock(330_003);
  const retry = await cold();
  const duringRetry = await retry.text();
  await h.drain();
  t.diagnostic(`t=330003: body=${duringRetry === lastGood ? 'last-good' : 'replaced'}; upstream calls=${h.calls()}`);
  assert.equal(duringRetry, lastGood, 'second 503 must not replace last-good at t=330003');
  assert.equal(retry.headers.get('x-writing-source'), 'fallback');
  assert.equal(h.calls(), 3, 'second 503 from cold isolate');
  assert.equal(h.store.get(sharedKey), sharedEntry, 'failure did not rewrite the original shared entry');

  h.setClock(360_000);
  const lastMillisecond = await cold();
  assert.equal(lastMillisecond.headers.get('x-writing-source'), 'fallback');
  assert.equal(await lastMillisecond.text(), lastGood);
  h.setClock(360_001);
  const expired = await cold();
  assert.equal(expired.headers.get('x-writing-source'), 'fallback');
  assert.equal(await expired.text(), template, 'cold handler cannot serve shared bytes at their original expiry');
  t.diagnostic('t=360000: last-good; t=360001: built fallback at the exact 360s boundary');
});

test('Warm Writing keeps its own last-good during shared-expiry backoff and recovers after retry', async t => {
  const h = harness();
  const cold = h.newIsolate();
  h.setClock(1);
  const live = await h.call('/api/writing');
  assert.equal(live.headers.get('x-writing-source'), 'live-feed');
  const lastGood = await live.text();
  assert.match(lastGood, /\/p\/first/);
  const [key, snapshot] = [...h.store][0];

  h.setInput(false);
  h.setClock(360_001);
  const failed = await h.call('/api/writing/');
  assert.equal(failed.headers.get('x-writing-source'), 'fallback');
  assert.equal(await failed.text(), lastGood, 'first failure after shared expiry');
  assert.equal(h.calls(), 2);

  h.setClock(360_002);
  const warm = await h.call('/api/writing');
  const warmBody = await warm.text();
  t.diagnostic(`t=360002 warm=${warmBody === lastGood ? 'LAST_GOOD' : 'BUILT'} upstream calls=${h.calls()}`);
  assert.equal(warm.headers.get('x-writing-source'), 'fallback');
  assert.equal(warmBody, lastGood, 'same warm handler must not switch to built during backoff');
  const coldRead = await cold('/api/writing/');
  assert.equal(coldRead.headers.get('x-writing-source'), 'fallback');
  assert.equal(await coldRead.text(), template, 'cold handler cannot use expired warm bytes');
  assert.equal(h.calls(), 2, 'neither handler retries during backoff');
  assert.equal(h.store.get(key), snapshot, 'failure did not overwrite or re-date the shared snapshot');
  for (const [entryKey, entry] of h.store) {
    if (entryKey !== key) assert.doesNotMatch(await entry.clone().text(), /\/p\/first/, 'retry entry must not contain expired warm HTML');
  }

  h.setInput('recovered');
  h.setClock(390_000);
  assert.equal(await (await h.call()).text(), lastGood, 'still in backoff one millisecond before retry');
  assert.equal(h.calls(), 2);
  h.setClock(390_001);
  const recovered = await h.call();
  assert.equal(recovered.headers.get('x-writing-source'), 'live-feed');
  const recoveredBody = await recovered.text();
  assert.match(recoveredBody, /\/p\/recovered/);
  assert.equal(h.calls(), 3);
  const shared = await cold();
  assert.equal(shared.headers.get('x-writing-source'), 'live-feed');
  assert.equal(await shared.text(), recoveredBody, 'successful retry publishes a new shared snapshot');
  assert.equal(h.calls(), 3);
  t.diagnostic('t=360002 cold=BUILT with no extra fetch; t=390001 recovered snapshot shared after one retry');
});
