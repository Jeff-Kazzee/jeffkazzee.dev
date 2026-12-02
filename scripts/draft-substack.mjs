/**
 * Drafts blog mirrors from the Substack feed.
 *
 * For each feed post with no file in src/content/blog/, this copies the post's
 * images into the repo, then writes the post with draft: true and local image
 * paths. Nothing here publishes: a person reads the draft and sets
 * draft: false by hand. It only ever creates files; it never changes one that
 * exists. If an image fails to copy, that post's draft is not written, so the
 * next run tries it again.
 *
 *     npm run draft:substack                 every post not mirrored yet
 *     npm run draft:substack -- <slug> ...   only these posts
 *
 * The feed holds the 20 newest posts, so an older post still needs copying by
 * hand.
 */

import { createHash } from 'node:crypto';
import { linkSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchFeed, parseBodies, parseFeed, postKey } from '../src/lib/substack-feed.mjs';
import { get, parse } from './lib/frontmatter.mjs';
import { htmlToMarkdown } from './lib/substack-markdown.mjs';

const BLOG = fileURLToPath(new URL('../src/content/blog', import.meta.url));
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

/** Slugs and post keys already taken, by published posts and by drafts alike. */
function mirrored(blogDir) {
  const taken = new Set();
  for (const name of readdirSync(blogDir).filter((n) => n.endsWith('.md'))) {
    taken.add(name.replace(/\.md$/, ''));
    const front = parse(readFileSync(join(blogDir, name), 'utf8'));
    const canonical = front && get(front, 'canonicalUrl')?.replace(/^['"]|['"]$/g, '');
    if (canonical) taken.add(postKey(canonical));
  }
  return taken;
}

function draftFile(post, markdown) {
  const head = [
    `title: ${JSON.stringify(post.title)}`,
    `description: ${JSON.stringify(post.description)}`,
    `pubDate: ${post.pubDate.slice(0, 10)}`,
    `canonicalUrl: ${post.url}`,
    'tags: []',
    'draft: true',
  ];
  return `---\n${head.join('\n')}\n---\n\n${markdown}`;
}

/**
 * Copies one post's images into _images/, named from each URL so a name never
 * points at a different picture. Throws before writing anything partial.
 *
 * @returns {Promise<Map<string, string>>} each URL to its path from the post
 */
async function copyImages(id, urls, blogDir, fetchImage) {
  const out = join(blogDir, '_images');
  const files = [];
  for (const url of urls) {
    const response = await fetchImage(url);
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    const type = (response.headers.get('content-type') || '').split(';')[0];
    if (!EXT[type]) throw new Error(`unexpected content type ${type || 'none'} for ${url}`);
    const name = `${id}-${createHash('sha256').update(url).digest('hex').slice(0, 12)}.${EXT[type]}`;
    files.push({ url, name, bytes: Buffer.from(await response.arrayBuffer()) });
  }
  if (files.length > 0) mkdirSync(out, { recursive: true });
  // Always rewritten, through a temporary file and a rename, so the final name
  // only ever holds a complete image. A half-written one from a failed run is replaced.
  for (const { name, bytes } of files) {
    const temporary = join(out, `.${name}.${process.pid}.tmp`);
    try {
      writeFileSync(temporary, bytes);
      renameSync(temporary, join(out, name));
    } finally {
      rmSync(temporary, { force: true });
    }
  }
  return new Map(files.map(({ url, name }) => [url, `./_images/${name}`]));
}

/**
 * Creates the draft only if no file has its name, and only ever as a complete
 * file: it is written under a temporary name, then hard-linked into place, which
 * fails if the name exists. A failed write leaves nothing that would block a retry.
 */
function createDraft(path, text) {
  const temporary = join(dirname(path), `.${basename(path)}.${process.pid}.tmp`);
  try {
    writeFileSync(temporary, text);
    linkSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

/**
 * Writes a draft for each feed post not mirrored yet, with its images copied.
 *
 * @param {string} xml the feed
 * @param {{ blogDir?: string, only?: string[], fetchImage?: typeof fetch }} [options]
 * @returns {Promise<{ written: { id: string, notes: string[] }[], noBody: string[], notInFeed: string[], failed: { id: string, reason: string }[] }>}
 */
export async function draftPosts(xml, { blogDir = BLOG, only = [], fetchImage = fetch } = {}) {
  // Same test the site's feed loader uses for a cut-off answer.
  if (!xml.includes('</rss>')) throw new Error('the feed is incomplete');
  const posts = parseFeed(xml);
  if (posts.length === 0) throw new Error('no posts in the feed');

  const bodies = parseBodies(xml);
  const taken = mirrored(blogDir);
  const wanted = (post) => only.length === 0 || only.includes(post.id);
  const result = { written: [], noBody: [], failed: [], notInFeed: only.filter((id) => !posts.some((post) => post.id === id)) };

  for (const post of posts.filter(wanted)) {
    if (taken.has(post.id) || taken.has(postKey(post.url))) continue;
    const html = bodies.get(post.id);
    if (!html) {
      result.noBody.push(post.id);
      continue;
    }
    let paths;
    try {
      paths = await copyImages(post.id, htmlToMarkdown(html).images, blogDir, fetchImage);
    } catch (error) {
      result.failed.push({ id: post.id, reason: error.message });
      continue;
    }
    // The images come from the converter, not from scanning the Markdown, so
    // an image-shaped example in code is never touched.
    const { markdown, notes } = htmlToMarkdown(html, { imagePath: (url) => paths.get(url) });
    // Never overwrites: a draft someone is editing must stay as it is.
    createDraft(join(blogDir, `${post.id}.md`), draftFile(post, markdown));
    result.written.push({ id: post.id, notes });
  }
  return result;
}

async function main() {
  const { written, noBody, notInFeed, failed } = await draftPosts(await fetchFeed(undefined, { timeoutMs: 30000 }), {
    only: process.argv.slice(2),
  });

  for (const id of notInFeed) console.log(`Not in the feed: ${id}. The feed holds the 20 newest posts.`);
  for (const id of noBody) console.log(`Skipped ${id}: the feed has no body for it.`);
  for (const { id, reason } of failed) console.log(`Not drafted ${id}: an image did not copy (${reason}). Run again to retry.`);
  if (written.length === 0) {
    console.log('No new posts to draft.');
  } else {
    for (const { id, notes } of written) {
      console.log(`Drafted src/content/blog/${id}.md`);
      for (const note of notes) console.log(`  Not mirrored: ${note}`);
    }
    console.log('\nEach draft stays off the site until a person reads it and sets draft: false.');
  }
  if (failed.length > 0) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
