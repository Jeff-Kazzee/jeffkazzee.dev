import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { canonicalSitemapFilter } from '../src/lib/sitemap-policy.mjs';
import { join } from 'node:path';

// Run after the build: check delivered URLs, not the filter's implementation.
const origin = 'https://jeffkazzee.dev';
const sitemap = readdirSync('dist')
  .filter((file) => /^sitemap-\d+\.xml$/.test(file))
  .map((file) => readFileSync(join('dist', file), 'utf8')).join('');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

test('the sitemap lists only self-canonical HTML pages', () => {
  assert.ok(urls.length > 0, 'build a nonempty sitemap first');
  for (const url of urls) {
    const path = new URL(url).pathname;
    const html = readFileSync(join('dist', path, 'index.html'), 'utf8');
    const canonical = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/);
    assert.equal(canonical?.[1], url, `sitemap canonical mismatch: ${url}`);
  }
});

test('every published collection article keeps its HTML and declared canonical', () => {
  // This endpoint uses getCollection: IDs include Astro slug overrides and normalization.
  const { posts } = JSON.parse(readFileSync('dist/api/content.json', 'utf8'));
  assert.ok(posts.length > 0, 'build a nonempty published article index first');
  for (const post of posts) {
    const local = post.url;
    assert.equal(new URL(local).origin, origin);
    const declared = post.canonicalUrl ?? local;
    const html = readFileSync(join('dist', decodeURIComponent(new URL(local).pathname), 'index.html'), 'utf8');
    const canonical = html.match(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    assert.equal(canonical, declared, `canonical changed or missing: ${post.slug}`);
    assert.equal(urls.includes(local), declared === local, `wrong sitemap membership: ${post.slug}`);
  }
});

test('utility pages stay excluded and primary pages stay discoverable', () => {
  for (const path of ['/contact-thanks/', '/offline/']) assert.ok(!urls.includes(origin + path));
  for (const path of ['/', '/blog/', '/projects/', '/projects/ps5-agent-remote/']) {
    assert.ok(urls.includes(origin + path), path);
  }
});

test('future mirrors follow rendered canonicals without a pathname list', () => {
  const directory = mkdtempSync(join(tmpdir(), 'sitemap-policy-'));
  try {
    const pageDir = join(directory, 'blog', 'a-future-article');
    mkdirSync(pageDir, { recursive: true });
    const htmlPath = join(pageDir, 'index.html');
    const page = `${origin}/blog/a-future-article/`;
    const include = canonicalSitemapFilter(pathToFileURL(directory + '/'));
    writeFileSync(htmlPath, '<link href="https://jeffkazzee.substack.com/p/a-future-article" rel="canonical">');
    assert.equal(include(page), false);
    writeFileSync(htmlPath, `<link rel="canonical" href="${page}">`);
    assert.equal(include(page), true);
    writeFileSync(htmlPath, `<link rel="canonical" href="${page}"><meta content="noindex, follow" name="robots">`);
    assert.equal(include(page), false);
    writeFileSync(htmlPath, '<title>Missing canonical</title>');
    assert.throws(() => include(page), /Missing canonical/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('standalone Work and Markdown include the same client links', () => {
  const html = readFileSync('dist/projects/index.html', 'utf8');
  const md = readFileSync('dist/projects.md', 'utf8');
  for (const url of ['https://hclwellness.org/#toolkit-sections',
    'https://github.com/FreeForCharity/FFC-EX-hclwellness.org/pull/168',
    'https://hb.snfforms.com/forms']) {
    assert.ok(html.includes('href="' + url + '"') && md.includes('(' + url + ')'), url);
  }
});

test('coaching shows verified examples even after they move to Earlier work', () => {
  const html = readFileSync('dist/work-with-me/index.html', 'utf8');
  for (const slug of ['othernet', 'open-world-factbook']) {
    assert.ok(html.includes('href="/projects/' + slug + '/"'), slug);
  }
});

test('both homepage builds publish project screenshots, notes and release destinations', () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const { projects } = JSON.parse(readFileSync('dist/api/content.json', 'utf8'));
  const images = [...html.matchAll(/(?:src|srcset)="(\/[^" ]+\.avif)"/g)].map(([, path]) => path);
  for (const [slug, shot] of [['lala', 'lala'], ['ps5-agent-remote', 'ps5']]) {
    const project = projects.find((p) => p.slug === slug);
    for (const url of [`/projects/${slug}/`, project.repoUrl, project.releaseUrl, project.liveUrl].filter(Boolean)) {
      assert.ok(html.includes(`href="${url}"`), url);
    }
    for (const width of [540, 960]) {
      const path = images.find((url) => url.includes(`/${shot}-${width}.`));
      assert.ok(path, `${slug} screenshot at ${width}px`);
      assert.deepEqual(readFileSync(join('dist', path)), readFileSync(`app/static/home/${shot}-${width}.avif`));
      if (width === 960) assert.ok(html.includes(`href="${path}"`), 'enlarge ' + slug);
    }
  }
});
