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
  const writing = createWritingHandler({ now: () => clock, cache, fetchImpl: async () => {
    calls++;
    return input === false ? new Response('failed', { status: 503 }) : new Response(feed(input));
  } });
  const read = async url => url.pathname === '/blog/index.html' ? new Response(template) : Response.json({ posts: [] });
  const ctx = { waitUntil: promise => background.push(promise) };
  const call = (path = '/blog/', method = 'GET', revision = 'one') => writing(new Request(base + path, { method }), { WORKER_VERSION: { id: revision } }, ctx, read);
  const drain = async () => Promise.all(background.splice(0));
  return { call, drain, setClock: t => { clock = t; }, setInput: i => { input = i; }, failCache: () => { brokenCache = true; }, calls: () => calls, store };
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
