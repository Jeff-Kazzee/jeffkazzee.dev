// Overlay the prerendered Svelte pages on the Cloudflare build only.
// Astro still owns the guide and essay URLs, feeds and live Writing handler.
import { access, copyFile, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { guides, notes, sections, writing } from '../src/data/wiki.ts';
import { SITE } from '../src/data/agent-surface.mjs';
import { twinPath } from '../src/lib/agent-answers.mjs';

const app = new URL('../app/.svelte-kit/cloudflare/', import.meta.url);
const site = new URL('../dist/', import.meta.url);

await access(new URL('blog/index.html', site));
for (const assets of ['home/', '_app/immutable/assets/']) {
  await cp(new URL(assets, app), new URL(assets, site), { recursive: true });
}
// The static Svelte page has no router. Reuse just the existing privacy-filtered
// reporter from Astro's blog, which survives the overlay and the hashed build.
const blog = await readFile(new URL('blog/index.html', site), 'utf8');
const reporters = [];
for (const [tag, src] of blog.matchAll(/<script type="module" src="(\/_astro\/[\w.-]+\.js)"><\/script>/g)) {
  const code = await readFile(new URL('.' + src, site), 'utf8');
  if (code.includes('__SENTRY__') && code.includes('ingest.us.sentry.io')) reporters.push(tag);
}
const home = await readFile(new URL('index.html', app), 'utf8');
if (reporters.length !== 1 || !home.includes('</head>') || /<script\b/i.test(home)) {
  throw new Error('Expected one Astro error reporter and a script-free Svelte homepage');
}
await writeFile(new URL('index.html', site), home.replace('</head>', reporters[0] + '</head>'));

// Replace only HTML. Keep the matching Astro Markdown and sitemap entries.
const { projects } = JSON.parse(await readFile(new URL('api/content.json', site), 'utf8'));
for (const path of ['small-business/index.html', 'projects/index.html', ...projects.map(p => 'projects/' + p.slug + '/index.html')]) {
  await copyFile(new URL(path, app), new URL(path, site));
}

const link = ({ title, path }) => '[' + title + '](' + SITE + path + ')';
const index = (section) => {
  const lines = ['# The Wiki'];
  if (!section || section === 'guides') {
    lines.push('## Guides', ...guides.map(g => '- ' + link(g) + ' — ' + g.summary));
  }
  if (!section || section === 'notes') {
    lines.push('## Field notes', ...notes.map(n => '- ' + link(n) + ' — ' + n.summary));
  }
  if (!section || section === 'writing') {
    lines.push('## Writing', ...writing.map(post => '- ' + link(post)), link({ title: 'All writing', path: '/blog/' }));
  }
  return lines;
};

const article = note => [
  '# ' + note.title, 'Updated ' + note.updated, ...note.paragraphs,
  note.prompt ? '> ' + note.example : '```\n' + note.example + '\n```', ...note.after, '## Keep reading',
  link(guides.find(g => g.slug === note.guide)),
  link(notes.find(n => n.slug === note.related)),
  ...notes.filter(n => n.related === note.slug).map(n => 'Links here · ' + link(n)),
  link({ title: 'The Wiki', path: '/wiki/' }),
];

const sitemapFile = new URL('sitemap-0.xml', site);
const sitemap = await readFile(sitemapFile, 'utf8');
const additions = [];
for (const page of [...sections, ...notes]) {
  const dir = new URL('.' + page.path, site);
  await mkdir(dir, { recursive: true });
  await copyFile(new URL('.' + page.path + 'index.html', app), new URL('index.html', dir));
  const lines = 'guide' in page ? article(page) : index(page.slug);
  await writeFile(new URL('.' + twinPath(page.path), site), lines.join('\n\n') + '\n');
  const entry = '<loc>' + SITE + page.path + '</loc>';
  if (!sitemap.includes(entry)) additions.push('<url>' + entry + '</url>');
}
await writeFile(sitemapFile, sitemap.replace('</urlset>', additions.join('') + '</urlset>'));
