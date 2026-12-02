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

import { createHash, randomBytes } from 'node:crypto';
import { linkSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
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
 * Puts bytes at a path only if nothing is there, and only ever whole: they are
 * written under a temporary name in the same folder, then hard-linked into
 * place, which fails if the name exists.
 *
 * @returns {boolean} true if this call created the file, false if it existed
 */
function createOnce(path, bytes, { mayExist = false } = {}) {
  // A fresh random name, created with wx so it fails rather than reuse a file.
  // A leftover temporary name can still be a second link to a finished file,
  // and writing through it would truncate that file. Any failure here, even
  // EEXIST, is an error: it says nothing about whether the final file exists,
  // and the name taken is not ours to remove.
  const temporary = join(dirname(path), `.${basename(path)}.${process.pid}-${randomBytes(6).toString('hex')}.tmp`);
  try {
    writeFileSync(temporary, bytes, { flag: 'wx' });
  } catch (error) {
    // wx created the file unless the name was taken, so a cut-short write is ours to remove.
    if (error.code !== 'EEXIST') removeQuietly(temporary);
    throw error;
  }
  try {
    linkSync(temporary, path);
    return true;
  } catch (error) {
    // Only the link's EEXIST means the final file is already there.
    if (mayExist && error.code === 'EEXIST') return false;
    throw error;
  } finally {
    // The link is the commit point. Failing to tidy the temporary name after it
    // must not turn a created file into an error.
    removeQuietly(temporary);
  }
}

/** A leftover .tmp file is harmless: nothing reads names starting with a dot, and git ignores them. */
function removeQuietly(path) {
  try {
    rmSync(path, { force: true });
  } catch {
    // Left for a person to delete.
  }
}

/**
 * Copies one post's images into _images/. Each is named from a hash of its
 * bytes, so a name always means the same picture: an existing file is reused,
 * never replaced, and a concurrent run can't swap another draft's image.
 * Nothing here deletes an image, because another draft may already use the
 * same file. On a failure, the error lists the images this call added.
 *
 * @returns {Promise<{ paths: Map<string, string>, created: string[] }>} each URL's path from the post, and the files this call made
 */
async function copyImages(id, urls, blogDir, fetchImage) {
  const out = join(blogDir, '_images');
  const files = [];
  for (const url of urls) {
    const response = await fetchImage(url);
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    const type = (response.headers.get('content-type') || '').split(';')[0];
    if (!EXT[type]) throw new Error(`unexpected content type ${type || 'none'} for ${url}`);
    const bytes = Buffer.from(await response.arrayBuffer());
    const name = `${id}-${createHash('sha256').update(bytes).digest('hex').slice(0, 12)}.${EXT[type]}`;
    files.push({ url, name, bytes });
  }
  if (files.length > 0) mkdirSync(out, { recursive: true });
  const created = [];
  try {
    for (const { name, bytes } of files) {
      if (createOnce(join(out, name), bytes, { mayExist: true })) created.push(join(out, name));
    }
  } catch (error) {
    error.leftImages = created;
    throw error;
  }
  return { paths: new Map(files.map(({ url, name }) => [url, `./_images/${name}`])), created };
}

/**
 * Writes a draft for each feed post not mirrored yet, with its images copied.
 *
 * @param {string} xml the feed
 * @param {{ blogDir?: string, only?: string[], fetchImage?: typeof fetch }} [options]
 * @returns {Promise<{ written: { id: string, notes: string[] }[], noBody: string[], notInFeed: string[], failed: { id: string, reason: string, leftImages: string[] }[] }>}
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
    let paths, created;
    try {
      ({ paths, created } = await copyImages(post.id, htmlToMarkdown(html).images, blogDir, fetchImage));
    } catch (error) {
      result.failed.push({ id: post.id, reason: error.message, leftImages: error.leftImages ?? [] });
      continue;
    }
    // The images come from the converter, not from scanning the Markdown, so
    // an image-shaped example in code is never touched.
    const { markdown, notes } = htmlToMarkdown(html, { imagePath: (url) => paths.get(url) });
    // Never overwrites: a draft someone is editing must stay as it is. If the
    // draft can't be made, the images stay too, since another run's draft may
    // use the same files; the error lists the ones this run added.
    try {
      createOnce(join(blogDir, `${post.id}.md`), draftFile(post, markdown));
    } catch (error) {
      error.leftImages = created;
      throw error;
    }
    result.written.push({ id: post.id, notes });
  }
  return result;
}

async function main() {
  let outcome;
  try {
    outcome = await draftPosts(await fetchFeed(undefined, { timeoutMs: 30000 }), { only: process.argv.slice(2) });
  } catch (error) {
    for (const path of error.leftImages ?? []) console.log(`Image added for a post that was not drafted (another draft may share it): ${relative(process.cwd(), path)}`);
    throw error;
  }
  const { written, noBody, notInFeed, failed } = outcome;

  for (const id of notInFeed) console.log(`Not in the feed: ${id}. The feed holds the 20 newest posts.`);
  for (const id of noBody) console.log(`Skipped ${id}: the feed has no body for it.`);
  for (const { id, reason, leftImages } of failed) {
    console.log(`Not drafted ${id}: an image did not copy (${reason}). Run again to retry.`);
    for (const path of leftImages) console.log(`  Image added for a post that was not drafted (another draft may share it): ${relative(process.cwd(), path)}`);
  }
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
