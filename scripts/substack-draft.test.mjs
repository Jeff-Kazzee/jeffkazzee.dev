import assert from 'node:assert/strict';
import fs, { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { after, test } from 'node:test';

import { createSatteriMarkdownProcessor } from '@astrojs/markdown-satteri';

import markdownTidy from '../src/lib/markdown-tidy.mjs';
import { parseFeed } from '../src/lib/substack-feed.mjs';
import { draftPosts } from './draft-substack.mjs';
import { parse } from './lib/frontmatter.mjs';
import { htmlToMarkdown } from './lib/substack-markdown.mjs';

const CDN = 'https://substackcdn.com/image/fetch/$s_!FTP8!,w_1456/https%3A%2F%2Fexample.com%2Fa.png';
const md = (html) => htmlToMarkdown(html).markdown.trimEnd();

const dirs = [];
function blogDir(files = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'substack-draft-'));
  dirs.push(dir);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text);
  return dir;
}
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const item = (slug, { title = `Title of ${slug}`, description = 'A subtitle', body = '<p>Body</p>' } = {}) => `<item>
  <title><![CDATA[${title}]]></title>
  <description><![CDATA[${description}]]></description>
  <link>https://jeffkazzee.substack.com/p/${slug}</link>
  <guid isPermaLink="false">https://jeffkazzee.substack.com/p/${slug}</guid>
  <pubDate>Fri, 09 Oct 2026 17:14:24 GMT</pubDate>
  ${body === null ? '' : `<content:encoded><![CDATA[${body}]]></content:encoded>`}
</item>`;
const feed = (...items) => `<?xml version="1.0"?><rss><channel>${items.join('')}</channel></rss>`;

/** Stands in for the network: every image is a tiny PNG, and each URL asked for is recorded. */
function images(fail = () => false) {
  const asked = [];
  const fetchImage = async (url) => {
    asked.push(url);
    return fail(url) ? new Response('', { status: 503 }) : new Response(`png of ${url}`, { headers: { 'content-type': 'image/png' } });
  };
  return { asked, fetchImage };
}
const draft = (xml, options) => draftPosts(xml, { fetchImage: images().fetchImage, ...options });

test('paragraphs, emphasis, links and inline code', () => {
  assert.equal(
    md('<p>One <strong>bold</strong> and <em>soft</em> with <a href="https://a.test/x_(y)">a link</a> and <code>a_b</code>.</p><p>Two</p>'),
    'One **bold** and *soft* with [a link](https://a.test/x_%28y%29) and `a_b`.\n\nTwo',
  );
});

test('text that would be Markdown or HTML stays text', () => {
  assert.equal(md('<p>a *b* _c_ [d] &lt;script&gt; &amp;amp; \\</p>'), 'a \\*b\\* \\_c\\_ \\[d\\] \\<script> \\&amp; \\\\');
  assert.equal(md('<p># not a heading</p><p>- not a list</p><p>1. not a list</p><p>&gt; not a quote</p>'), '\\# not a heading\n\n\\- not a list\n\n1\\. not a list\n\n\\> not a quote');
});

test('headings start at h2 because the page title is the h1', () => {
  assert.equal(md('<h1>A</h1><h2><br>B</h2><h3>C</h3>'), '## A\n\n## B\n\n### C');
});

test('line breaks: one is a hard break, a run is a new paragraph, edge ones go', () => {
  assert.equal(md('<p><br>One<br>Two<br><br><br>Three<br></p>'), 'One  \nTwo\n\nThree');
});

test('lists, including paragraphs inside items and nesting', () => {
  assert.equal(md('<ul><li><p>One</p></li><li><p>Two</p><ul><li><p>Inner</p></li></ul></li></ul>'), '- One\n- Two\n\n  - Inner');
  assert.equal(md('<ol><li><p>A</p></li><li><p>B</p></li></ol>'), '1. A\n2. B');
});

test('quotes and code blocks', () => {
  assert.equal(md('<blockquote><p>One</p><p>Two</p></blockquote>'), '> One\n>\n> Two');
  assert.equal(md('<pre><code><code>a *b* &lt;c&gt;\n</code></code></pre>'), '```\na *b* <c>\n```');
  assert.equal(md('<pre><code>```</code></pre>'), '````\n```\n````');
});

test('a Substack figure becomes an image and a caption, with its buttons and sources gone', () => {
  const html = `<div class="captioned-image-container"><figure><a class="image-link image2" href="${CDN}"><div class="image2-inset"><picture><source srcset="x"><img src="${CDN}" alt="A [lone] person" width="1"></picture></div><div class="image-link-expand"><button><svg><polyline points="1"></polyline></svg></button></div></a><figcaption class="image-caption">Table 2 of GSA&#8217;s report</figcaption></figure></div>`;
  assert.equal(md(html), `![A lone person](${CDN})\n\n*Table 2 of GSA’s report*`);
});

test('the subscribe button is dropped', () => {
  assert.equal(md('<p>Keep</p><p class="button-wrapper"><a href="https://x.test/subscribe"><span>Subscribe</span></a></p>'), 'Keep');
});

test('anything it cannot carry is a visible note, never a silent loss', () => {
  for (const [html, note] of [
    ['<div class="twitter-embed" data-attrs="{}"></div>', 'an embedded X post'],
    ['<iframe src="https://x.test"></iframe>', 'a <iframe> element'],
    ['<table><tr><td>Cell</td></tr></table>', 'a <table> element'],
    ['<p><img src="https://evil.test/a.png" alt=""></p>', 'an image from https://evil.test/a.png'],
  ]) {
    const { markdown, notes } = htmlToMarkdown(html);
    assert.deepEqual(notes, [note]);
    // A URL in a note is written as a link, [url](<url>), like any bare URL.
    const text = markdown.replaceAll('\\', '').replace(/\[([^\]]+)\]\(<[^>]+>\)/g, '$1');
    assert.ok(text.includes(`**Not mirrored:** ${note}`), markdown);
  }
});

test('an embed inside a paragraph is a note too, and the text around it stays', () => {
  const { markdown, notes } = htmlToMarkdown('<p>Watch <iframe src="https://example.test/video"></iframe> here.</p>');
  assert.deepEqual(notes, ['a <iframe> element']);
  assert.ok(markdown.startsWith('Watch '), markdown);
  assert.ok(markdown.trimEnd().endsWith(' here.'), markdown);
  assert.equal(md('<p>A <span>plain</span> <u>styled</u> <sup>1</sup> word</p>'), 'A plain styled 1 word');
  assert.deepEqual(htmlToMarkdown('<p>A <span>plain</span> <sup>1</sup> word</p>').notes, []);
});

test('anything in a figure besides its image and caption is a note', () => {
  const poster = htmlToMarkdown(`<figure><img src="${CDN}"><iframe src="https://example.test/video"></iframe><figcaption>Watch here</figcaption></figure>`);
  assert.deepEqual(poster.notes, ['a <iframe> element']);
  assert.ok(poster.markdown.includes('*Watch here*'), poster.markdown);
  assert.deepEqual(htmlToMarkdown(`<figure><img src="${CDN}"><img src="${CDN}"></figure>`).notes, ['a second image in a figure']);
  const pictures = `<figure><picture><source srcset="x"><img src="${CDN}"></picture><picture><img src="${CDN}"></picture><figcaption>Two</figcaption></figure>`;
  assert.deepEqual(htmlToMarkdown(pictures).notes, ['a second image in a figure']);
});

test('feed text in a note stays text, in a paragraph or a figure', () => {
  const source = '&lt;img src=x onerror=alert(1)&gt;*_`[a](b)';
  for (const html of [`<p><img src="${source}"></p>`, `<figure><img src="${source}"></figure>`]) {
    assert.equal(
      htmlToMarkdown(html).markdown,
      '**Not mirrored:** an image from \\<img src=x onerror=alert(1)>\\*\\_\\`\\[a\\](b). Check the Substack post before publishing.\n',
    );
  }
  assert.ok(htmlToMarkdown('<table></table>').markdown.includes('a \\<table> element'));
});

test('a backslash in alt text is escaped, so it cannot swallow the closing bracket', () => {
  assert.equal(md(`<figure><img src="${CDN}" alt="C:\\"></figure>`), `![C:\\\\](${CDN})`);
  assert.equal(md(`<p><img src="${CDN}" alt="a\\b"></p>`), `![a\\\\b](${CDN})`);
});

test('a link with an unsafe scheme keeps its text and loses the link', () => {
  assert.equal(md('<p><a href="javascript:alert(1)">click</a></p>'), 'click');
});

test('writes a draft with the fields the blog collection needs, and draft: true', async () => {
  const dir = blogDir();
  const body = `<p>Hello</p><div class="captioned-image-container"><figure><img src="${CDN}" alt=""></figure></div>`;
  const { written } = await draft(feed(item('new-post', { title: 'Why: a "title"', description: 'Sub: title', body })), { blogDir: dir });
  assert.deepEqual(written, [{ id: 'new-post', notes: [] }]);

  const text = readFileSync(join(dir, 'new-post.md'), 'utf8');
  assert.equal(text.split('\n').find((line) => line.startsWith('title:')), 'title: "Why: a \\"title\\""');
  assert.ok(text.includes('\npubDate: 2026-10-09\n'));
  assert.ok(text.includes('\ncanonicalUrl: https://jeffkazzee.substack.com/p/new-post\n'));
  assert.ok(text.includes('\ntags: []\ndraft: true\n---\n'));
  assert.match(text, /Hello\n\n!\[\]\(\.\/_images\/new-post-[0-9a-f]{12}\.png\)\n$/);
});

test('the draft line is always true: nothing the feed says can publish a post', async () => {
  const dir = blogDir();
  await draft(feed(item('sneaky', { title: 'x\ndraft: false', description: 'draft: false', body: '<p>draft: false</p>' })), { blogDir: dir });
  const front = parse(readFileSync(join(dir, 'sneaky.md'), 'utf8'));
  assert.deepEqual(front.blocks.get('draft'), ['draft: true']);
});

test('skips a post already mirrored by slug, by canonicalUrl, or as a draft', async () => {
  const dir = blogDir({
    'same-slug.md': '---\ntitle: x\n---\n',
    'other-name.md': '---\ntitle: x\ncanonicalUrl: "https://jeffkazzee.substack.com/p/moved/"\n---\n',
    'in-review.md': '---\ntitle: x\ndraft: true\ncanonicalUrl: https://jeffkazzee.substack.com/p/in-review\n---\nJeff is editing this.\n',
    '_note.txt': 'ignored',
  });
  const { written } = await draft(feed(item('same-slug'), item('moved'), item('in-review'), item('fresh')), { blogDir: dir });
  assert.deepEqual(written.map(({ id }) => id), ['fresh']);
  assert.equal(readFileSync(join(dir, 'in-review.md'), 'utf8').includes('Jeff is editing this.'), true);
});

test('a second run writes nothing', async () => {
  const dir = blogDir();
  const xml = feed(item('once'));
  assert.equal((await draft(xml, { blogDir: dir })).written.length, 1);
  const first = readFileSync(join(dir, 'once.md'), 'utf8');
  assert.equal((await draft(xml, { blogDir: dir })).written.length, 0);
  assert.equal(readFileSync(join(dir, 'once.md'), 'utf8'), first);
});

test('named slugs limit the run and an unknown one is reported', async () => {
  const dir = blogDir();
  const { written, notInFeed } = await draft(feed(item('one'), item('two')), { blogDir: dir, only: ['two', 'gone'] });
  assert.deepEqual(written.map(({ id }) => id), ['two']);
  assert.deepEqual(notInFeed, ['gone']);
  assert.deepEqual(readdirSync(dir), ['two.md']);
});

test('a post with no body in the feed is skipped, never written as a stub', async () => {
  const dir = blogDir();
  assert.deepEqual((await draft(feed(item('empty', { body: null })), { blogDir: dir })).noBody, ['empty']);
  assert.deepEqual(readdirSync(dir), []);
});

test('a cut-off or empty feed throws and writes nothing', async () => {
  const dir = blogDir();
  await assert.rejects(draft(`<rss><channel>${item('cut')}`, { blogDir: dir }), /incomplete/);
  await assert.rejects(draft('<rss></rss>', { blogDir: dir }), /no posts/);
  assert.deepEqual(readdirSync(dir), []);
});

test('the saved feed fixture drafts through the same parser the site uses', async () => {
  const xml = readFileSync(new URL('./fixtures/substack-feed.xml', import.meta.url), 'utf8');
  const dir = blogDir();
  const { written, noBody } = await draft(xml, { blogDir: dir });
  assert.equal(written.length + noBody.length, parseFeed(xml).length);
});

test('nothing goes missing quietly: every probe, in every container, is kept or noted', () => {
  // Each probe either survives into the Markdown (its marker is there) or adds a note.
  const probes = {
    iframe: { html: '<iframe src="https://example.test/probe"></iframe>', marker: null },
    table: { html: '<table><tr><td>PROBE-TABLE</td></tr></table>', marker: 'PROBE-TABLE' },
    text: { html: 'PROBE-TEXT', marker: 'PROBE-TEXT' },
    image: { html: `<img src="https://substackcdn.com/probe-image.png">`, marker: 'probe-image.png' },
    unknown: { html: '<widget>PROBE-WIDGET</widget>', marker: 'PROBE-WIDGET' },
  };
  const first = `<img src="${CDN}">`;
  const containers = {
    'top level': (p) => p,
    p: (p) => `<p>${p}</p>`,
    li: (p) => `<ul><li>${p}</li></ul>`,
    'directly under ul': (p) => `<ul>${p}<li>item</li></ul>`,
    'directly under ol': (p) => `<ol>${p}<li>item</li></ol>`,
    blockquote: (p) => `<blockquote>${p}</blockquote>`,
    heading: (p) => `<h2>Title ${p}</h2>`,
    a: (p) => `<p><a href="https://example.test/">${p}</a></p>`,
    figure: (p) => `<figure>${first}${p}<figcaption>Cap</figcaption></figure>`,
    'figure > div': (p) => `<figure>${first}<div>${p}</div><figcaption>Cap</figcaption></figure>`,
    'figure > picture': (p) => `<figure><picture>${first}</picture><picture>${p}</picture><figcaption>Cap</figcaption></figure>`,
    picture: (p) => `<picture><source srcset="x">${p}</picture>`,
    'div > picture': (p) => `<div><picture>${p}</picture></div>`,
    'p > picture': (p) => `<p>Text <picture>${p}</picture></p>`,
  };
  const lost = [];
  for (const [where, wrap] of Object.entries(containers)) {
    for (const [what, { html, marker }] of Object.entries(probes)) {
      const { markdown, notes } = htmlToMarkdown(wrap(html));
      const kept = marker !== null && markdown.replaceAll('\\', '').includes(marker);
      if (!kept && notes.length === 0) lost.push(`${what} in ${where}`);
    }
  }
  assert.deepEqual(lost, []);
});

test('images are copied while drafting, and a published post is never touched', async () => {
  const published = '---\ntitle: x\n---\n\n![Keep](https://substackcdn.com/existing.png)\n';
  const dir = blogDir({ 'existing.md': published });
  const net = images();
  const other = 'https://substackcdn.com/other.png';
  const body = `<p><img src="${CDN}"></p><figure><img src="${CDN}"></figure><p><img src="${other}"></p>`;
  const { written } = await draftPosts(feed(item('new', { body })), { blogDir: dir, fetchImage: net.fetchImage });
  assert.deepEqual(written, [{ id: 'new', notes: [] }]);
  assert.deepEqual(net.asked, [CDN, other]);
  assert.equal(readFileSync(join(dir, 'existing.md'), 'utf8'), published);
  const text = readFileSync(join(dir, 'new.md'), 'utf8');
  const paths = [...text.matchAll(/\]\(\.\/(_images\/[^)]+)\)/g)].map((m) => m[1]);
  assert.equal(paths.length, 3);
  assert.equal(paths[0], paths[1]);
  assert.notEqual(paths[0], paths[2]);
  assert.equal(readFileSync(join(dir, paths[0]), 'utf8'), `png of ${CDN}`);
  assert.equal(readFileSync(join(dir, paths[2]), 'utf8'), `png of ${other}`);
  assert.ok(!text.includes('substackcdn.com'), text);
});

test('an image that fails to copy leaves no draft, and the next run tries again', async () => {
  const dir = blogDir();
  const xml = feed(item('flaky', { body: `<p>Hi</p><p><img src="${CDN}"></p>` }));
  const first = await draftPosts(xml, { blogDir: dir, fetchImage: images(() => true).fetchImage });
  assert.deepEqual(first.written, []);
  assert.equal(first.failed[0].id, 'flaky');
  assert.deepEqual(readdirSync(dir), []);
  const second = await draftPosts(xml, { blogDir: dir, fetchImage: images().fetchImage });
  assert.deepEqual(second.written.map(({ id }) => id), ['flaky']);
});

test('an image link written as code stays literal and is never fetched', async () => {
  const dir = blogDir();
  const link = '![Example](https://substackcdn.com/example.png)';
  const body = `<pre><code>${link}</code></pre><p>Literal &#96; then <code>${link}</code> then literal &#96;.</p>`;
  const net = images();
  await draftPosts(feed(item('code', { body })), { blogDir: dir, fetchImage: net.fetchImage });
  const text = readFileSync(join(dir, 'code.md'), 'utf8');
  assert.deepEqual(net.asked, []);
  assert.equal(text.split(link).length - 1, 2, text);
});

/** Makes the next write of a file ending in `suffix` stop after 3 bytes, as a full disk would. */
async function withShortWrite(suffix, run) {
  const write = fs.writeFileSync;
  let armed = true;
  fs.writeFileSync = (path, data, options) => {
    if (armed && String(path).endsWith(suffix)) {
      armed = false;
      write(path, data.slice(0, 3), options);
      throw Object.assign(new Error('disk full (test)'), { code: 'ENOSPC' });
    }
    return write(path, data, options);
  };
  syncBuiltinESMExports();
  try {
    await run();
  } finally {
    fs.writeFileSync = write;
    syncBuiltinESMExports();
  }
}

test('a half-written image is never kept: the retry writes it whole', async () => {
  const dir = blogDir();
  const xml = feed(item('short', { body: `<p><img src="${CDN}"></p>` }));
  const fetchImage = async () => new Response('complete', { headers: { 'content-type': 'image/png' } });
  await withShortWrite('.tmp', async () => {
    assert.equal((await draftPosts(xml, { blogDir: dir, fetchImage })).failed.length, 1);
  });
  assert.deepEqual(readdirSync(dir).filter((name) => name.endsWith('.md')), []);
  assert.deepEqual(readdirSync(join(dir, '_images')), []);
  assert.equal((await draftPosts(xml, { blogDir: dir, fetchImage })).written.length, 1);
  const [image] = readdirSync(join(dir, '_images'));
  assert.equal(readFileSync(join(dir, '_images', image), 'utf8'), 'complete');
});

test('a half-written draft leaves nothing behind, so the retry drafts it', async () => {
  const dir = blogDir();
  const xml = feed(item('short'));
  await withShortWrite('.tmp', async () => {
    await assert.rejects(draft(xml, { blogDir: dir }), { code: 'ENOSPC' });
  });
  assert.deepEqual(readdirSync(dir), []);
  assert.equal((await draft(xml, { blogDir: dir })).written.length, 1);
  assert.match(readFileSync(join(dir, 'short.md'), 'utf8'), /\ndraft: true\n/);
});

test('text that looks like Markdown renders as that same text on the site', async () => {
  // The site's own processor and plugin, as astro.config.mjs sets them.
  const site = await createSatteriMarkdownProcessor({ syntaxHighlight: false, mdastPlugins: [markdownTidy] });
  const literals = [
    '---', '***', '___', '- - -', '===', '-', '+', '# Not a heading', '#hashtag', '> not a quote',
    '- not a list', '+ not a list', '* not a list', '1. not a list', '2) not a list', '~~~', '```',
    '~~not struck~~', 'a | b', '| a | b |', '<div>not html</div>', '[not](a link)', 'x * y',
    'snake_case_name', '1.5 million', '=sum(A1)', '+1 vote', '#1 priority', 'a\\b',
  ];
  const html = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const text = (rendered) => rendered.replace(/<br>\n?/g, '\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const wrong = [];
  for (const literal of literals) {
    for (const [body, expected] of [[`<p>${html(literal)}</p>`, literal], [`<p>Start<br>${html(literal)}</p>`, `Start\n${literal}`]]) {
      const { code } = await site.render(htmlToMarkdown(body).markdown);
      const paragraph = code.match(/^<p>([\s\S]*)<\/p>\n?$/);
      if (!paragraph || /<(?!br>)/.test(paragraph[1]) || text(paragraph[1]) !== expected) wrong.push(`${JSON.stringify(expected)} -> ${JSON.stringify(code)}`);
    }
  }
  for (const [body, expected] of [
    ['<p>API<strong>~$0.67.</strong></p>', '<p>API<strong>~$0.67.</strong></p>'],
    ['<p>word<em>(aside)</em>word</p>', '<p>word<em>(aside)</em>word</p>'],
    ['<p>a <b>bold</b> b</p>', '<p>a <strong>bold</strong> b</p>'],
    ['<p><strong>*x*</strong> and <em>_y_</em></p>', '<p><strong>*x*</strong> and <em>_y_</em></p>'],
    ['<p>Kimi~$67, MiniMax~$11</p>', '<p>Kimi~$67, MiniMax~$11</p>'],
    ['<p>Sample <code>foo\n-bar</code>.</p>', '<p>Sample <code>foo -bar</code>.</p>'],
    ['<p>Read this!<a href="https://example.test/article">Article</a></p>', '<p>Read this!<a href="https://example.test/article">Article</a></p>'],
    ['<p>Wow! Really!</p>', '<p>Wow! Really!</p>'],
    ['<p><em>Look!</em><a href="https://example.test/">here</a></p>', '<p><em>Look!</em><a href="https://example.test/">here</a></p>'],
    ['<p>Sample <code>a\n# b\n&gt; c</code>.</p>', '<p>Sample <code>a # b &gt; c</code>.</p>'],
  ]) {
    const { code } = await site.render(htmlToMarkdown(body).markdown);
    if (code.trim() !== expected) wrong.push(`${JSON.stringify(body)} -> ${JSON.stringify(code)}`);
  }
  assert.deepEqual(wrong, []);
});

test('a run that loses a race for the same draft changes nothing the winner wrote', async () => {
  const dir = blogDir();
  const xml = (title) => feed(item('race', { title, body: `<p><img src="${CDN}"></p>` }));
  const png = (text) => new Response(text, { headers: { 'content-type': 'image/png' } });
  const gate = Promise.withResolvers();
  const loser = draftPosts(xml('Loser'), { blogDir: dir, fetchImage: async () => (await gate.promise, png('loser bytes')) });
  const winner = await draftPosts(xml('Winner'), { blogDir: dir, fetchImage: async () => png('winner bytes') });
  assert.equal(winner.written.length, 1);
  gate.resolve();
  const lost = await loser.catch((error) => error);
  assert.equal(lost.code, 'EEXIST');
  const draftText = readFileSync(join(dir, 'race.md'), 'utf8');
  assert.match(draftText, /title: "Winner"/);
  const used = draftText.match(/\]\(\.\/(_images\/[^)]+)\)/)[1];
  assert.equal(readFileSync(join(dir, used), 'utf8'), 'winner bytes');
  // The loser's own image is kept and reported, never deleted: it can't know no draft uses it.
  assert.equal(lost.leftImages.length, 1);
  assert.equal(readFileSync(lost.leftImages[0], 'utf8'), 'loser bytes');
});

test('an image file that already exists is reused, never replaced', async () => {
  const dir = blogDir();
  const bytes = 'same picture';
  const fetchImage = async () => new Response(bytes, { headers: { 'content-type': 'image/png' } });
  await draftPosts(feed(item('first', { body: `<p><img src="${CDN}"></p>` })), { blogDir: dir, fetchImage });
  const [name] = readdirSync(join(dir, '_images'));
  const before = fs.statSync(join(dir, '_images', name)).ino;
  rmSync(join(dir, 'first.md'));
  await draftPosts(feed(item('first', { body: `<p><img src="${CDN}"></p>` })), { blogDir: dir, fetchImage });
  assert.deepEqual(readdirSync(join(dir, '_images')), [name]);
  assert.equal(fs.statSync(join(dir, '_images', name)).ino, before);
});

test('a run that loses the race for a draft never deletes an image the winner uses', async () => {
  // Same bytes, so both runs share one image file. The other run, a real
  // process, finishes its draft while this one is between its image and its draft.
  const dir = blogDir();
  const xml = feed(item('shared', { body: `<p><img src="${CDN}"></p>` }));
  const draftPath = join(dir, 'shared.md');
  const link = fs.linkSync;
  fs.linkSync = (from, to) => {
    if (to === draftPath) {
      const other = spawnSync(process.execPath, ['--input-type=module', '-e', `
        import { draftPosts } from ${JSON.stringify(new URL('./draft-substack.mjs', import.meta.url).href)};
        const fetchImage = async () => new Response('same', { headers: { 'content-type': 'image/png' } });
        const r = await draftPosts(${JSON.stringify(xml)}, { blogDir: ${JSON.stringify(dir)}, fetchImage });
        if (r.written.length !== 1) throw new Error(JSON.stringify(r));`], { encoding: 'utf8' });
      assert.equal(other.status, 0, other.stderr);
    }
    return link(from, to);
  };
  syncBuiltinESMExports();
  try {
    const fetchImage = async () => new Response('same', { headers: { 'content-type': 'image/png' } });
    await assert.rejects(draftPosts(xml, { blogDir: dir, fetchImage }), { code: 'EEXIST' });
  } finally {
    fs.linkSync = link;
    syncBuiltinESMExports();
  }
  const used = readFileSync(draftPath, 'utf8').match(/\]\(\.\/(_images\/[^)]+)\)/)[1];
  assert.equal(readFileSync(join(dir, used), 'utf8'), 'same');
});

test('once a draft is linked into place, failing to tidy its temporary file changes nothing', async () => {
  const dir = blogDir();
  const xml = feed(item('tidy', { body: `<p><img src="${CDN}"></p>` }));
  const remove = fs.rmSync;
  fs.rmSync = (path, ...args) => {
    if (/\.tidy\.md\.[\w-]+\.tmp$/.test(String(path))) throw Object.assign(new Error('unlink failed (test)'), { code: 'EACCES' });
    return remove(path, ...args);
  };
  syncBuiltinESMExports();
  let outcome;
  try {
    outcome = await draft(xml, { blogDir: dir });
  } finally {
    fs.rmSync = remove;
    syncBuiltinESMExports();
  }
  assert.deepEqual(outcome.written.map(({ id }) => id), ['tidy']);
  const used = readFileSync(join(dir, 'tidy.md'), 'utf8').match(/\]\(\.\/(_images\/[^)]+)\)/)[1];
  assert.ok(fs.existsSync(join(dir, used)));
});

test('a leftover temporary name linked to a finished image can never be written through', async () => {
  const dir = blogDir();
  const xml = feed(item('stale', { body: `<p><img src="${CDN}"></p>` }));
  const fetchImage = async () => new Response('complete', { headers: { 'content-type': 'image/png' } });
  const draftPath = join(dir, 'stale.md');
  const { rmSync: remove, linkSync: link, writeFileSync: write } = fs;
  const fault = (code) => Object.assign(new Error(`${code} (test)`), { code });
  try {
    // 1. The image links into place, tidying its temporary name fails, then the draft fails.
    fs.rmSync = (path, ...args) => (String(path).includes('/_images/.') ? (() => { throw fault('EACCES'); })() : remove(path, ...args));
    fs.linkSync = (from, to) => (to === draftPath ? (() => { throw fault('ENOSPC'); })() : link(from, to));
    syncBuiltinESMExports();
    const error = await draftPosts(xml, { blogDir: dir, fetchImage }).catch((caught) => caught);
    assert.equal(error.code, 'ENOSPC');
    const [image] = error.leftImages;
    assert.equal(fs.statSync(image).nlink, 2, 'the leftover temporary name is a second link');
    fs.rmSync = remove;
    fs.linkSync = link;
    // 2. A later run is cut short while writing its temporary image file.
    fs.writeFileSync = (path, bytes, ...args) => {
      if (String(path).includes('/_images/.')) {
        write(path, bytes.slice(0, 3), ...args);
        throw fault('ENOSPC');
      }
      return write(path, bytes, ...args);
    };
    syncBuiltinESMExports();
    assert.equal((await draftPosts(xml, { blogDir: dir, fetchImage })).failed.length, 1);
    fs.writeFileSync = write;
    syncBuiltinESMExports();
    // 3. The retry drafts the post, and the image it points at is still whole.
    assert.equal((await draftPosts(xml, { blogDir: dir, fetchImage })).written.length, 1);
    assert.equal(readFileSync(image, 'utf8'), 'complete');
  } finally {
    Object.assign(fs, { rmSync: remove, linkSync: link, writeFileSync: write });
    syncBuiltinESMExports();
  }
});

test('a taken temporary name fails the post, leaves that file alone, and the retry drafts it', async () => {
  const dir = blogDir();
  const xml = feed(item('taken', { body: `<p><img src="${CDN}"></p>` }));
  const fetchImage = async () => new Response('complete', { headers: { 'content-type': 'image/png' } });
  const write = fs.writeFileSync;
  let taken;
  fs.writeFileSync = (path, bytes, options) => {
    if (!taken && String(path).includes('/_images/.')) {
      taken = path;
      write(path, 'someone else', { flag: 'wx' });
    }
    return write(path, bytes, options);
  };
  syncBuiltinESMExports();
  let first;
  try {
    first = await draftPosts(xml, { blogDir: dir, fetchImage });
  } finally {
    fs.writeFileSync = write;
    syncBuiltinESMExports();
  }
  assert.ok(taken);
  assert.equal(first.failed.length, 1);
  assert.equal(fs.existsSync(join(dir, 'taken.md')), false);
  assert.equal(readFileSync(taken, 'utf8'), 'someone else');
  assert.equal((await draftPosts(xml, { blogDir: dir, fetchImage })).written.length, 1);
  const used = readFileSync(join(dir, 'taken.md'), 'utf8').match(/\]\(\.\/(_images\/[^)]+)\)/)[1];
  assert.equal(readFileSync(join(dir, used), 'utf8'), 'complete');
});

test('heading text renders as that same text on the site', async () => {
  const site = await createSatteriMarkdownProcessor({ syntaxHighlight: false, mdastPlugins: [markdownTidy] });
  const wrong = [];
  for (const heading of ['Issue #', 'Tags ##', 'C#', '#1 tip', '#', 'Done! #', 'A # in the middle', '## both ##', 'x * y', 'a_b_c', 'Cost ~$5', 'Read this!']) {
    const html = heading.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const { metadata } = await site.render(htmlToMarkdown(`<h2>${html}</h2>`).markdown);
    const text = metadata.headings?.[0]?.text;
    if (text !== heading) wrong.push(`${JSON.stringify(heading)} -> ${JSON.stringify(text)}`);
  }
  assert.deepEqual(wrong, []);
});

test('a bare URL in text renders as a link to exactly that URL', async () => {
  const site = await createSatteriMarkdownProcessor({ syntaxHighlight: false, mdastPlugins: [markdownTidy] });
  const wrong = [];
  for (const [text, url, shown = url] of [
    ['Source: https://example.test/archive/Login_PIA_(March_2026).pdf', 'https://example.test/archive/Login_PIA_(March_2026).pdf'],
    ['See https://x.test/a*b*c.', 'https://x.test/a*b*c'],
    ['Home: https://x.test/~user/a_b, then more', 'https://x.test/~user/a_b'],
    ['Query https://x.test/path?q=a_b&r=1!', 'https://x.test/path?q=a_b&amp;r=1', 'https://x.test/path?q=a_b&amp;r=1'],
    ['(see https://x.test/a_b)', 'https://x.test/a_b'],
    ['Visit www.x.test/a_b.', 'http://www.x.test/a_b', 'www.x.test/a_b'],
    ['Wiki https://x.test/wiki/Foo_(bar) now', 'https://x.test/wiki/Foo_(bar)'],
  ]) {
    const { code } = await site.render(htmlToMarkdown(`<p>${text.replace(/&/g, '&amp;')}</p>`).markdown);
    const plain = code.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').trim();
    if (!code.includes(`<a href="${url}">${shown}</a>`) || plain !== text) wrong.push(`${JSON.stringify(text)} -> ${JSON.stringify(code)}`);
  }
  // A link whose text is or holds a URL stays one link, with that text.
  for (const [body, expected] of [
    ['<p>Join at <a href="https://luma.com/zo-3fd5">https://luma.com/zo-3fd5</a> today</p>', '<p>Join at <a href="https://luma.com/zo-3fd5">https://luma.com/zo-3fd5</a> today</p>'],
    ['<p><a href="https://x.test/a_b">read https://x.test/a_b now</a></p>', '<p><a href="https://x.test/a_b">read https://x.test/a_b now</a></p>'],
    ['<p><a href="javascript:x">https://x.test/a_b</a></p>', '<p><a href="https://x.test/a_b">https://x.test/a_b</a></p>'],
  ]) {
    const { code } = await site.render(htmlToMarkdown(body).markdown);
    if (code.trim() !== expected) wrong.push(`${JSON.stringify(body)} -> ${JSON.stringify(code)}`);
  }
  assert.deepEqual(wrong, []);
});
