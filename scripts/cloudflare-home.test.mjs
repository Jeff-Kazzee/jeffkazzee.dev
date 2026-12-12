import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { availability } from '../src/data/agent-surface.mjs';
import preview from '../worker/preview.mjs';

const root = new URL('../dist/', import.meta.url);
const home = await readFile(new URL('index.html', root), 'utf8');

test('the Worker ships the prerendered Svelte homepage with no client router', async () => {
  const svelte = new URL('../app/.svelte-kit/cloudflare/index.html', import.meta.url);
  assert.equal(home, await readFile(svelte, 'utf8'));
  assert.doesNotMatch(home, /<script\b/i);
  assert.match(home, /<h1[^>]*><span>Jeff<\/span> Kazzee<\/h1>/);
  assert.match(home, /href="\/blog\/">The Wiki<\/a>/);
  assert.match(home, /\/home\/listen-250\.avif/);
  const email = availability.contact.find(item => item.label === 'Email').href;
  assert.equal(home.split('href="' + email + '"').length - 1, 2);
  for (const href of ['/projects/', '/blog/', '/projects/context-engine/', '/projects/vivary/', '/work-with-me/']) {
    assert.ok(home.includes('href="' + href + '"'), href);
    await stat(new URL('.' + href + 'index.html', root));
  }
  assert.ok(home.includes('href="/context-engine/#demo"'));
  assert.match(await readFile(new URL('context-engine/index.html', root), 'utf8'), /id="demo"/);
  assert.match(home, /href="https:\/\/highsignalsociety\.com\/"/);
  assert.match(home, /href="https:\/\/jeffkazzee\.substack\.com\/p\//);
});

test('CSS, fonts, and all responsive illustrations are packaged with the site', async () => {
  const paths = [...home.matchAll(/(?:\.\/_app\/|\/home\/)[-a-zA-Z0-9_./]+\.(?:css|woff2|avif)/g)].map(m => m[0]);
  const cssPath = paths.find(path => path.endsWith('.css'));
  assert.ok(cssPath);
  const css = await readFile(new URL(cssPath, root), 'utf8');
  for (const path of new Set([...paths, ...css.match(/\/home\/[\w.-]+/g)])) {
    await stat(new URL(path.replace(/^\//, ''), root));
  }
});

test('the public preview prevents indexing and preserves response headers', async () => {
  const request = new Request('https://preview.example/');
  const env = { ASSETS: { fetch: () => new Response(home, { headers: { 'Content-Type': 'text/html' } }) } };
  const res = await preview.fetch(request, env);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('x-robots-tag'), /noindex/);
  assert.equal(res.headers.get('content-type'), 'text/html');
  assert.ok(res.headers.has('content-security-policy'));
  assert.equal(await res.text(), home);
});
