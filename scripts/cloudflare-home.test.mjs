import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { availability } from '../src/data/agent-surface.mjs';
import { guides, notes, sections, writing } from '../src/data/wiki.ts';
import preview from '../worker/preview.mjs';

const root = new URL('../dist/', import.meta.url);
const home = await readFile(new URL('index.html', root), 'utf8');

test('the Worker ships the prerendered Svelte homepage with no client router', async () => {
  const svelte = new URL('../app/.svelte-kit/cloudflare/index.html', import.meta.url);
  const scripts = home.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
  assert.equal(scripts.length, 1, 'only the existing Astro reporter can run');
  const reporter = scripts[0];
  assert.match(reporter, /^<script type="module" src="\/_astro\/[\w.-]+\.js"><\/script>$/);
  assert.ok((await readFile(new URL('blog/index.html', root), 'utf8')).includes(reporter));
  const code = await readFile(new URL('.' + reporter.match(/src="([^"]+)"/)[1], root), 'utf8');
  assert.match(code, /__SENTRY__/);
  assert.match(code, /ingest\.us\.sentry\.io/);
  assert.ok(home.replace(reporter, '') === await readFile(svelte, 'utf8'), 'preserve the Svelte document');
  assert.match(home, /<h1[^>]*><span>Jeff<\/span> Kazzee<\/h1>/);
  assert.match(home, /href="\/wiki\/">The Wiki<\/a>/);
  assert.match(home, /\/home\/listen-250\.avif/);
  const email = availability.contact.find(item => item.label === 'Email').href;
  assert.equal(home.split('href="' + email + '"').length - 1, 2);
  for (const href of ['/projects/', '/wiki/', '/projects/lala/', '/projects/ps5-agent-remote/', '/small-business/', '/work-with-me/']) {
    assert.ok(home.includes('href="' + href + '"'), href);
    await stat(new URL('.' + href + 'index.html', root));
  }
  assert.doesNotMatch(home, /context-engine|othernet|vivary/i);
  for (const slug of ['context-engine', 'othernet', 'vivary']) {
    assert.ok((await pageAt('/projects/')).split('id="earlier"')[1].includes('/projects/' + slug + '/'));
    await stat(new URL('projects/' + slug + '/index.html', root));
  }
  assert.match(await readFile(new URL('context-engine/index.html', root), 'utf8'), /id="demo"/);
  assert.match(home, /href="https:\/\/highsignalsociety\.com\/"/);
  for (const url of ['https://freeforcharity.org/volunteer/', 'https://justlalaapp.xyz/',
    'https://github.com/kazzee-labs/lala', 'https://github.com/kazzee-labs/lala/releases/tag/v0.1.1',
    'https://github.com/Jeff-Kazzee/ps5-agent-remote', 'https://github.com/Jeff-Kazzee/ps5-agent-remote/releases/tag/v0.3.1']) {
    assert.ok(home.includes('href="' + url + '"'), url);
  }
});

const htmlLinkTargets = html => [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"[^>]*>/gi)].map(match => match[1]);
const markdownLinkTargets = markdown => [...markdown.matchAll(/\[[^\]\n]+\]\(([^)\s]+)\)/g)].map(match => match[1]);
const youtubeGuide = 'https://thelittleaicompany.com/guides/youtube-strategy/';
const youtubePdf = youtubeGuide + 'youtube-strategy-field-guide.pdf';

test('guide link checks reject plain URLs, prefix matches and data attributes', () => {
  assert.deepEqual(htmlLinkTargets('<a href="' + youtubePdf + '">PDF</a> ' + youtubeGuide), [youtubePdf]);
  assert.deepEqual(htmlLinkTargets('<a data-href="' + youtubeGuide + '">Guide</a>'), []);
  assert.deepEqual(markdownLinkTargets('[PDF](' + youtubePdf + ') ' + youtubeGuide), [youtubePdf]);
  assert.deepEqual(markdownLinkTargets(youtubeGuide), []);
});

test('the assembled homepage features the YouTube guide in HTML and Markdown', async () => {
  const href = '/blog/youtube-strategy-field-guide/';
  assert.ok(htmlLinkTargets(home).includes(href), href);
  const markdown = await readFile(new URL('index.md', root), 'utf8');
  assert.ok(markdownLinkTargets(markdown).includes('https://jeffkazzee.dev' + href), href);
  const article = await pageAt(href);
  const targets = htmlLinkTargets(article);
  for (const url of [youtubeGuide, youtubePdf]) assert.ok(targets.includes(url), url);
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

const pageAt = path => readFile(new URL('.' + path + 'index.html', root), 'utf8');

test('every Svelte destination accepts Astro page transitions and honors reduced motion', async () => {
  // If only the source opts in, Chromium throws InvalidStateError on a real link click.
  for (const path of ['/', ...sections.map(s => s.path), ...notes.map(n => n.path)]) {
    const html = await pageAt(path);
    // The opt-in must be available before the first external stylesheet loads.
    const beforeSheets = html.split(/<link\b[^>]*\.css"/, 1)[0];
    const css = beforeSheets.match(/<style>(.*?)<\/style>/s)?.[1].replace(/\s+/g, '') ?? '';
    assert.match(css, /@view-transition\{navigation:auto;?\}/, path);
    assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{@view-transition\{navigation:none;?\}/, path);
  }
});

test('the main navigation leads back to The Wiki on the assembled Astro pages', async () => {
  for (const path of ['/projects/', '/work-with-me/', '/blog/', ...guides.map(g => g.path), ...writing.map(w => w.path)]) {
    const nav = (await pageAt(path)).match(/<nav\b[^>]*aria-label="Main"[^>]*>(.*?)<\/nav>/s)?.[1];
    assert.ok(nav, path);
    assert.match(nav, /<a\b[^>]*href="\/wiki\/"[^>]*>\s*The Wiki\s*<\/a>/, path);
  }
});

test('Wiki filters are ordinary links to prerendered pages with matching Markdown', async () => {
  const groups = { guides, notes, writing };
  for (const { slug, path } of sections) {
    const html = await pageAt(path);
    const markdown = await readFile(new URL('.' + path.slice(0, -1) + '.md', root), 'utf8');
    assert.doesNotMatch(html, /<script\b|GUIDE_DRAFT_SENTINEL/);
    assert.ok(html.includes('href="' + path + '" aria-current="page"'), path);
    for (const filter of sections) assert.ok(html.includes('href="' + filter.path + '"'));
    for (const [group, items] of Object.entries(groups)) {
      for (const item of items) {
        const visible = !slug || slug === group;
        assert.equal(html.includes('href="' + item.path + '"'), visible, path + item.path);
        assert.equal(markdown.includes(item.path), visible, path + item.path);
      }
    }
  }
});

test('Wiki links lead to published guides and a small selection of real posts', async () => {
  const index = JSON.parse(await readFile(new URL('api/content.json', root), 'utf8'));
  assert.ok(writing.length > 0 && writing.length <= 2);
  assert.ok(guides.length > writing.length);
  assert.ok((await pageAt('/wiki/')).includes('href="/blog/"'));
  for (const item of [...guides, ...writing]) {
    const records = guides.includes(item) ? index.guides : index.posts;
    const record = records.find(row => new URL(row.url).pathname === item.path);
    assert.equal(record?.title, item.name ?? item.title, item.path);
    assert.ok((await pageAt(item.path)).includes('href="/wiki/"'), item.path);
  }
  assert.ok((await pageAt('/blog/')).includes('href="/wiki/"'));
});

test('notes have guide links, a next note, automatic backlinks and discoverable canonical URLs', async () => {
  const sitemap = await readFile(new URL('sitemap-0.xml', root), 'utf8');
  for (const page of [...sections, ...notes]) {
    const html = await pageAt(page.path);
    const canonical = 'https://jeffkazzee.dev' + page.path;
    assert.equal(sitemap.split('<loc>' + canonical + '</loc>').length, 2, page.path);
    assert.ok(html.includes('rel="canonical" href="' + canonical + '"'));
    assert.doesNotMatch(html, /<script\b|GUIDE_DRAFT_SENTINEL/);
    for (const [, path] of html.matchAll(/href="([^"]+\.css)"/g)) {
      await stat(new URL(path, new URL('.' + page.path, root)));
    }
  }
  for (const note of notes) {
    const html = await pageAt(note.path);
    const md = await readFile(new URL('.' + note.path.slice(0, -1) + '.md', root), 'utf8');
    const guide = guides.find(item => item.slug === note.guide);
    const next = notes.find(item => item.slug === note.related);
    assert.ok(next && guide && next !== note);
    for (const link of [guide, next]) {
      assert.ok(html.includes('href="' + link.path + '"'));
      assert.ok(md.includes(link.path));
      assert.ok((await pageAt(link.path)).includes('href="' + note.path + '"'), link.path);
    }
  }
});

test('Work opens with the same studio, example and single inquiry in HTML and Markdown', async () => {
  const html = await pageAt('/projects/');
  const markdown = await readFile(new URL('projects.md', root), 'utf8');
  const [lead, clients, independent] = html.split('<main')[1].split('</section>');
  const inquiry = 'https://highsignalsociety.com/inquiry/';
  assert.match(lead, /<h1[^>]*>High Signal Society<\/h1>/);
  const paragraphs = [...lead.matchAll(/<p\b[^>]*>([^<]+)<\/p>/g)].map(m => m[1]);
  assert.equal(paragraphs.length, 2);
  assert.match(paragraphs[0], /co-founded High Signal Society.*local service businesses/);
  assert.match(paragraphs[1], /Healthy Community Lifespaces.*screen-reader labels.*six pages.*old link working/);
  assert.deepEqual([...lead.matchAll(/href="([^"]+)"/g)].map(m => m[1]), [inquiry, '/small-business/']);
  assert.ok(lead.includes('href="' + inquiry + '">Tell us about your project'));
  assert.ok(markdown.includes([
    '# High Signal Society', ...paragraphs, '[Tell us about your project](' + inquiry + ')', '[Websites and AI for small businesses](https://jeffkazzee.dev/small-business/)'
  ].join('\n\n')));
  assert.match(clients, /hclwellness.*pull\/168.*SNF Printing/s);
  for (const [, href] of clients.matchAll(/href="([^"]+)"/g)) assert.ok(markdown.includes(href), href);
  assert.ok(markdown.includes('## Independent work'));
  assert.match(independent, /<h2[^>]*>Independent work<\/h2>/);
  for (const path of ['/wiki/writing/', '/wiki/notes/']) {
    assert.ok(independent.includes('href="' + path + '"'));
    assert.ok(markdown.includes('https://jeffkazzee.dev' + path));
  }
  assert.ok(html.includes('href="/work-with-me/"'));
});

test('Work gives the studio and each project one distinct illustration', async () => {
  const html = await pageAt('/projects/');
  const main = html.split('<main')[1].split('</main>')[0];
  const [selected, earlier] = main.split('<h2 id="earlier">');
  assert.ok(earlier);
  assert.doesNotMatch(main, /_images|_astro|<img[^>]*\.(?:png|webp)/);
  const { projects } = JSON.parse(await readFile(new URL('api/content.json', root)));
  const art = [...main.matchAll(/data-project="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(art.sort(), projects.map(p => p.slug).sort());
  const hero = main.match(/<img [^>]*src="([^"]+\.svg)"/);
  assert.ok(hero, 'Missing studio illustration');
  const source = slug => readFile(new URL('../src/assets/work/' + slug + '.svg', import.meta.url), 'utf8');
  assert.equal(await readFile(new URL('.' + hero[1], root), 'utf8'), await source('high-signal-society'));

  // Resolve each URL against its own built stylesheet. This catches both
  // missing assets and drawings accidentally assigned to the wrong card.
  const drawings = new Map();
  for (const [, file] of html.matchAll(/href="([^"]+\.css)"/g)) {
    const url = new URL(file, new URL('projects/', root));
    const css = await readFile(url, 'utf8');
    const rules = /\[data-project=["']?([\w-]+)["']?\][^{]*\{[^}]*?url\(["']?([^"')]+\.svg)/g;
    for (const [, slug, asset] of css.matchAll(rules)) {
      drawings.set(slug, await readFile(new URL(asset, url), 'utf8'));
    }
  }
  assert.equal(new Set(drawings.values()).size, projects.length);
  for (const p of projects) {
    const group = p.archived || p.status === 'deprecated' ? earlier : selected;
    assert.ok(group.includes('href="/projects/' + p.slug + '/"'), p.slug);
    const svg = drawings.get(p.slug);
    assert.equal(svg, await source(p.slug), p.slug);
    assert.doesNotMatch(svg, /<(?:image|script|foreignObject)\b/i, p.slug);
  }
  assert.match(earlier, /neon-noir-detective-agency/);
  assert.match(earlier, /bellamente/);
});

test('Work and every project share the same large preview card', async () => {
  const { projects } = JSON.parse(await readFile(new URL('api/content.json', root)));
  const original = await readFile(new URL('../src/assets/work/share.png', import.meta.url));
  for (const path of ['/projects/', ...projects.map(p => new URL(p.url).pathname)]) {
    const html = await pageAt(path);
    const shares = [...html.matchAll(/property="og:image" content="([^"]+)"/g)];
    assert.equal(shares.length, 1, path);
    const image = new URL(shares[0][1]);
    assert.equal(image.origin, 'https://jeffkazzee.dev', path);
    assert.deepEqual(await readFile(new URL('.' + image.pathname, root)), original, path);
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'), path);
    assert.ok(html.includes('name="twitter:image" content="' + image.href + '"'), path);
  }
});

test('all project URLs use matching Svelte, Markdown, sitemap and API content', async () => {
  const { projects } = JSON.parse(await readFile(new URL('api/content.json', root)));
  const sitemap = await readFile(new URL('sitemap-0.xml', root), 'utf8');
  const app = new URL('../app/.svelte-kit/cloudflare/', import.meta.url);
  for (const path of ['/projects/', ...projects.map(p => new URL(p.url).pathname)]) {
    const html = await pageAt(path);
    assert.equal(html, await readFile(new URL('.' + path + 'index.html', app), 'utf8'));
    assert.doesNotMatch(html, /<script\b|alpha release acceptance|262 countries|11 browser games/i);
    assert.ok(html.includes('href="/wiki/"'));
    assert.ok(html.includes('href="https://highsignalsociety.com/inquiry/"'));
    assert.ok(html.includes('rel="canonical" href="https://jeffkazzee.dev' + path + '"'));
    assert.equal(sitemap.split('<loc>https://jeffkazzee.dev' + path + '</loc>').length, 2);
    for (const [, src] of html.matchAll(/<img\b[^>]*src="([^"]+)"/g)) {
      await stat(new URL('.' + src, root));
    }
    assert.doesNotMatch(html, /<img\b[^>]*\.(?:png|webp|avif)|<figure\b|project-crows\./i, path);
    if (path === '/projects/') continue;
    const p = projects.find(item => new URL(item.url).pathname === path);
    const md = await readFile(new URL('.' + new URL(p.markdownUrl).pathname, root), 'utf8');
    assert.ok(html.includes('data-project="' + p.slug + '"'));
    assert.ok(html.includes('href="/projects/"'));
    const facts = html.match(/<aside>.*?<dl>(.*?)<\/dl>/s)?.[1] ?? '';
    const date = new Date(p.date).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });
    assert.ok(facts.includes(`<time datetime="${p.date}">${date}</time>`), path);
    assert.equal(facts.includes('<dt>Tags</dt>'), p.tags.length > 0, path);
    if (p.tags.length) assert.ok(facts.includes(p.tags.join(' · ')), path);
    assert.ok(md.includes('- Status: ' + p.status));
    assert.ok(md.includes(p.description));
    assert.ok(html.includes(p.description));
    for (const link of [p.repoUrl, p.liveUrl, p.releaseUrl].filter(Boolean)) {
      assert.ok(html.includes('href="' + link + '"'), link);
      assert.ok(md.includes(link), link);
    }
  }
  for (const file of ['projects/context-engine/index.html', 'projects/context-engine.md', 'context-engine/index.html', 'context-engine.md']) {
    const text = await readFile(new URL(file, root), 'utf8');
    assert.match(text, /24\.22\.1.*26\.12\.1/, file);
    assert.doesNotMatch(text, /Node 24 or newer/, file);
  }
  const othernet = projects.find(p => p.slug === 'othernet');
  assert.equal(othernet.liveUrl, 'https://othernet.jeffkazzee.dev/');
  assert.equal(othernet.releaseUrl, 'https://github.com/Jeff-Kazzee/othernet/releases/latest/download/Othernet-Windows-x64.zip');
  for (const url of [othernet.liveUrl, othernet.releaseUrl]) {
    assert.ok((await pageAt('/projects/othernet/')).includes('href="' + url + '"'), url);
  }
  const detail = await pageAt('/projects/othernet/');
  assert.match(detail, /Windows x64 ZIP/);
  assert.doesNotMatch(detail, /Windows beta/);
  const vivary = projects.find(p => p.slug === 'vivary');
  assert.equal(vivary.status, 'beta');
  assert.match(vivary.releaseUrl, /^https:\/\/github.com\/vivary-dev\/vivary\/releases\//);
  assert.ok((await pageAt('/projects/context-engine/')).includes('href="/context-engine/#demo"'));
});

test('small business examples lead to the studio and keep coaching separate', async () => {
  const page = await pageAt('/small-business/');
  const twin = await readFile(new URL('small-business.md', root), 'utf8');
  for (const text of ['my town?', 'same reply.', 'follow up?', 'https://highsignalsociety.com/inquiry/', '/work-with-me/']) {
    assert.ok(page.includes(text) && twin.includes(text), text);
  }
  assert.ok((await readFile(new URL('sitemap-0.xml', root), 'utf8')).includes('<loc>https://jeffkazzee.dev/small-business/</loc>'));
});
