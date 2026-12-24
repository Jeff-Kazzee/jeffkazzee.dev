// Checks the built Boris Cherny article in dist/. CI runs it after the build.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { ideas, meta, sources } from '../src/features/boris-cherny-claude-code/content.mjs';

const BUDGET_KB = 240; // first phone visit, same limit as the home page
const file = (path) => new URL('../dist' + path, import.meta.url);
const read = (path) => readFileSync(file(path), 'utf8');
const path = `/blog/${meta.slug}`;
const html = read(`${path}/index.html`);
const twin = read(`${path}.md`);

test('every post is linked and every quote is short, in the page and in the Markdown', () => {
  assert.equal(ideas.length, 12);
  for (const idea of ideas) {
    assert.ok(idea.quote.split(/\s+/).length < 15, `quote ${idea.n} is 15 words or more`);
    for (const text of [html, twin]) {
      assert.ok(text.includes(idea.post), `no link to post ${idea.n}`);
      assert.ok(text.includes(idea.quote), `no quote ${idea.n}`);
    }
  }
  for (const { url } of sources.flatMap((group) => group.items)) assert.ok(html.includes(url), url);
});

test('jump links resolve, ids are unique and there is one h1', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  for (const { slug } of ideas) assert.ok(ids.includes(slug), slug);
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), '#' + id);
  assert.equal(html.match(/<h1\b/g)?.length, 1);
});

test('nothing loads from another site and every local file exists', () => {
  const loads = [...html.matchAll(/<(?:img|script|source|link|iframe|video|use|image)\b[^>]*?\s(?:src|srcset|href|xlink:href)="([^"]+)"[^>]*>/g)];
  for (const [tag, value] of loads) {
    if (/rel="(?:canonical|alternate)"/.test(tag) || /^(?:#|data:)/.test(value)) continue;
    for (const url of value.split(',').map((part) => part.trim().split(/\s+/)[0])) {
      assert.doesNotMatch(url, /^(?:https?:)?\/\//);
      assert.ok(existsSync(file(url.split(/[?#]/)[0])), url);
    }
  }
  const share = html.match(/property="og:image" content="https:\/\/jeffkazzee\.dev([^"]+)"/)?.[1];
  assert.ok(share && existsSync(file(share)), 'share image');
});

test('the Writing page, feed, sitemap and content index list the article under its own title', () => {
  const entry = JSON.parse(read('/api/content.json')).posts.find((post) => post.slug === meta.slug);
  assert.deepEqual([entry?.title, entry?.description, entry?.pubDate], [meta.title, meta.description, meta.published]);
  assert.ok(html.includes(`<link rel="canonical" href="https://jeffkazzee.dev${path}/">`));
  assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/);
  assert.match(html, /type="application\/rss\+xml"[^>]*href="https:\/\/jeffkazzee\.dev\/rss\.xml"/);
  for (const list of ['/blog/index.html', '/rss.xml', '/sitemap-0.xml', '/llms-full.txt']) assert.ok(read(list).includes(`${path}/`), list);
});

test('the copy has no em dashes and no private paths', () => {
  assert.doesNotMatch(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ''), /—/);
  assert.doesNotMatch(html + twin, /[A-Z]:\\Users|\/home\/[a-z]/);
});

test('a first visit stays under the budget', () => {
  // HTML gzipped, the fonts it names, and images that are not lazy.
  const fonts = new Set([...html.matchAll(/url\(["']?([^"')]+\.woff2)/g)].map((m) => m[1]));
  assert.equal(fonts.size, 4);
  const images = [...html.matchAll(/<img\b[^>]*\ssrc="(\/[^"]+)"[^>]*>/g)].filter(([tag]) => !/loading="lazy"/.test(tag)).map((m) => m[1]);
  const bytes = gzipSync(html, { level: 9 }).length + [...fonts, ...images].reduce((sum, url) => sum + statSync(file(url)).size, 0);
  assert.ok(bytes / 1024 <= BUDGET_KB, `${(bytes / 1024).toFixed(1)} KB`);
});
