import assert from 'node:assert/strict';
import test from 'node:test';
import vercel from '../vercel.json' with { type: 'json' };
import { createWorker } from '../worker/index.mjs';

const origin = 'https://local.example';
const docs = {
  '/index.html': '<h1>Home</h1>', '/index.md': '# Home', '/projects/index.html': '<h1>Projects</h1>',
  '/404.html': '<h1>Not found</h1>', '/blog/index.html': '<template id="writing-start"></template>built fallback<template id="writing-end"></template>',
  '/blog.md': '# Writing', '/api/content.json': '{"projects":[],"posts":[],"guides":[]}',
};
function runtime(extra = {}) {
  const lookups = [];
  const worker = createWorker({ fetchImpl: async () => new Response('offline', { status: 503 }), ...extra });
  const env = { ASSETS: { fetch: async input => {
    const request = new Request(input);
    const url = new URL(request.url);
    lookups.push(url.pathname);
    assert.equal(url.origin, origin);
    const exists = Object.hasOwn(docs, url.pathname);
    const body = exists ? docs[url.pathname] : 'Not Found';
    return new Response(request.method === 'HEAD' ? null : body, {
      status: exists ? 200 : 404,
      headers: { 'content-type': url.pathname.endsWith('.html') ? 'text/html; charset=utf-8'
        : url.pathname.endsWith('.json') ? 'application/json' : 'text/plain; charset=utf-8' },
    });
  } } };
  const get = (path, accept, method = 'GET') => worker.fetch(new Request(origin + path, { method, headers: accept ? { accept } : undefined }), env);
  return { get, lookups, worker, env };
}

test('Markdown-only GET uses the same build, mixed and HEAD stay HTML', async () => {
  const { get } = runtime();
  const html = await get('/', 'text/markdown, text/html');
  assert.match(html.headers.get('content-type'), /^text\/html/);
  assert.equal(await html.text(), docs['/index.html']);
  const md = await get('/', 'TEXT/MARKDOWN');
  assert.equal(md.headers.get('vary'), 'Accept');
  assert.equal(md.headers.get('x-markdown-tokens'), '2');
  assert.equal(await md.text(), docs['/index.md']);
  const head = await get('/', 'text/markdown', 'HEAD');
  assert.match(head.headers.get('content-type'), /^text\/html/);
  assert.equal(await head.text(), '');
  assert.equal(await (await get('/projects', 'text/markdown')).text(), docs['/projects/index.html']);
  const writing = await get('/blog/', 'text/markdown');
  assert.equal(await writing.text(), docs['/blog.md']);
  assert.equal(writing.headers.get('x-writing-source'), null);
});

test('legacy redirect keeps raw query and unknown route types stay 404', async () => {
  const { get, lookups } = runtime();
  const hop = await get('/projects/obscura?x=%2f&x=2', 'text/markdown');
  assert.equal(hop.status, 308);
  assert.equal(hop.headers.get('location'), '/projects/ps5-agent-remote/?x=%2f&x=2');
  assert.deepEqual(lookups, []);
  const missing = await get('/not-a-route');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), docs['/404.html']);
  for (const [path, type, body] of [['/missing.md', 'text/markdown', docs['/404.html']], ['/api/missing', 'text/plain', 'Not Found'], ['/_astro/missing.js', 'text/html', docs['/404.html']]]) {
    const response = await get(path);
    assert.equal(response.status, 404);
    assert.ok(response.headers.get('content-type').startsWith(type), path);
    assert.equal(await response.text(), body, path);
  }
});

test('bare /api negotiates 404 without the /api/ CORS header', async () => {
  const { get } = runtime();
  for (const [accept, type] of [
    ['application/json', 'application/json'],
    ['text/html', 'text/html; charset=utf-8'],
    ['text/markdown', 'text/plain; charset=utf-8'],
  ]) {
    for (const method of ['GET', 'HEAD']) {
      const bare = await get('/api', accept, method);
      assert.equal(bare.status, 404);
      assert.equal(bare.headers.get('content-type'), type);
      assert.equal(bare.headers.get('access-control-allow-origin'), null);
      const slash = await get('/api/', accept, method);
      assert.equal(slash.status, 404);
      assert.equal(slash.headers.get('content-type'), type);
      assert.equal(slash.headers.get('access-control-allow-origin'), '*');
    }
  }
});

test('API paths ending in .md keep the negotiated 404 type', async () => {
  const { get } = runtime();
  for (const [accept, type] of [
    ['text/markdown', 'text/plain; charset=utf-8'],
    ['text/html', 'text/html; charset=utf-8'],
    ['application/json', 'application/json'],
  ]) {
    const response = await get('/api/missing.md', accept);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('content-type'), type);
  }
});

test('served content index has UTF-8 JSON and unchanged bytes', async () => {
  const { get } = runtime();
  const path = '/api/content.json';
  for (const method of ['GET', 'HEAD']) {
    const response = await get(path, 'text/markdown', method);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');
    assert.equal(await response.text(), method === 'GET' ? docs[path] : '');
  }
  const post = await get(path, 'application/json', 'POST');
  assert.equal(post.status, 405);
  assert.equal(post.headers.get('content-type'), null);
});

test('agent tool dispatch reads the bound index and twin', async () => {
  const { worker, env, lookups } = runtime();
  const call = async (name, args) => (await worker.fetch(new Request(origin + '/api/mcp', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }),
  }), env)).json();
  assert.equal((await call('list_projects')).result.content[0].text, 'No projects match that filter.');
  assert.equal((await call('read_page', { path: '/' })).result.content[0].text, docs['/index.md']);
  assert.match((await call('read_page', { path: '//invalid.example/' })).result.content[0].text, /must be a page on this site/);
  assert.deepEqual(lookups, ['/api/content.json', '/index.md']);
});

test('legacy redirects carry the site policy and keep their own headers', async () => {
  const { get } = runtime();
  for (const [accept, type, body] of [['text/html', 'text/html', /<h1>Redirecting \(308\)<\/h1>/], ['*/*', 'text/plain', /^Redirecting\.\.\.\n$/]]) {
    for (const method of ['GET', 'HEAD']) {
      const page = await get('/projects/', accept, method);
      const hop = await get('/projects/obscura?x=1', accept, method);
      for (const { key } of vercel.headers.find(rule => rule.source === '/(.*)').headers) {
        assert.ok(hop.headers.get(key), key);
        assert.equal(hop.headers.get(key), page.headers.get(key), key);
      }
      assert.equal(hop.status, 308);
      assert.equal(hop.headers.get('location'), '/projects/ps5-agent-remote/?x=1');
      assert.equal(hop.headers.get('content-type'), type);
      assert.equal(hop.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
      assert.equal(hop.headers.get('access-control-allow-origin'), null);
      const text = await hop.text();
      if (method === 'HEAD') assert.equal(text, '');
      else assert.match(text, body);
    }
  }
});

test('every kind of response asks for HTTPS on this host only and turns off unused features', async () => {
  const { get } = runtime();
  for (const [path, accept, method] of [['/'], ['/', 'text/markdown'], ['/', undefined, 'HEAD'], ['/projects/obscura'], ['/not-a-route'], ['/blog/'], ['/api/mcp', undefined, 'OPTIONS']]) {
    const { headers } = await get(path, accept, method);
    // Subdomains are separate Workers, so this policy must not speak for them.
    assert.equal(headers.get('strict-transport-security'), 'max-age=2592000', path);
    for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'display-capture']) {
      assert.ok(headers.get('permissions-policy').split(', ').includes(feature + '=()'), path + ' ' + feature);
    }
  }
});

test('www page reads move to the apex; agent endpoints and other methods stay', async () => {
  const www = 'https://www.jeffkazzee.dev';
  const worker = createWorker({ fetchImpl: async () => new Response('offline', { status: 503 }) });
  const env = { ASSETS: { fetch: async () => new Response('{"projects":[],"posts":[]}', { headers: { 'content-type': 'application/json' } }) } };
  const send = (url, method = 'GET', init = {}) => worker.fetch(new Request(url, { method, ...init }), env);
  for (const path of ['/', '/projects/?a=%2f&a=2', '/projects/obscura?x=1', '//invalid.example/?x=1']) {
    for (const method of ['GET', 'HEAD']) {
      const hop = await send(www + path, method, { headers: { accept: 'text/html' } });
      assert.equal(hop.status, 308, path);
      assert.equal(hop.headers.get('location'), 'https://jeffkazzee.dev' + path);
      assert.equal(hop.headers.get('content-type'), 'text/html');
      assert.equal(hop.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
      // Pages on www were readable across origins, so the hop must be too.
      assert.equal(hop.headers.get('access-control-allow-origin'), '*');
      assert.equal(hop.headers.get('x-frame-options'), 'DENY');
      assert.equal((await hop.text()) === '', method === 'HEAD');
    }
  }
  // A www page left open may load only its own host's files, and an installed
  // www service worker can only be updated or retired at its own URL.
  for (const path of ['/api', '/api/content.json', '/.well-known/agent-card.json', '/sw.js', '/_astro/app.js', '/_app/immutable/assets/0.css', '/home/art.webp', '/images/art.png', '/favicon.svg', '/index.md', '/projects/vivary.md']) {
    assert.equal((await send(www + path)).headers.get('location'), null, path);
  }
  const rpc = await send(www + '/api/mcp', 'POST', { body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) });
  assert.equal(rpc.status, 200);
  assert.ok((await rpc.json()).result.tools.length);
  assert.equal((await send(www + '/', 'POST')).status, 405);
  for (const host of ['https://jeffkazzee.dev', 'https://preview.example', 'https://www.preview.example']) {
    assert.equal((await send(host + '/')).status, 200, host);
  }
});

test('only files that exist get the long cache rule', async () => {
  const file = '/_app/immutable/assets/0.hash.css';
  const { worker } = runtime();
  const env = { ASSETS: { fetch: async input => {
    const found = [file, '/_astro/app.js'].includes(new URL(new Request(input).url).pathname);
    return new Response(found ? 'file' : 'Not Found', { status: found ? 200 : 404 });
  } } };
  const cache = async path => (await worker.fetch(new Request(origin + path), env)).headers.get('cache-control');
  for (const path of [file, '/_astro/app.js']) assert.equal(await cache(path), 'public, max-age=31536000, immutable', path);
  for (const path of ['/_app/immutable/assets/gone.css', '/_astro/gone.js', '/.well-known/gone.json']) {
    assert.equal(await cache(path), 'public, max-age=0, must-revalidate', path);
  }
});
