/**
 * Copies remote images in blog posts into the repo.
 *
 * Posts mirrored from Substack point at substackcdn.com. The site's Content
 * Security Policy only allows images from this origin, so those images were
 * blocked, and a third-party image is a second DNS lookup, a second TLS
 * handshake and no width or height, so the text jumps when it arrives.
 *
 * This downloads each one to src/content/blog/_images/ and rewrites the
 * Markdown to the local path. Astro then serves it from this origin as an
 * optimized, lazily loaded image with its dimensions set.
 *
 *     node scripts/localize-remote-images.mjs [post.md ...]
 *
 * Run it after mirroring a new post. It skips images it has already copied.
 * Given paths, it reads and rewrites only those posts; with none, every post.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BLOG = fileURLToPath(new URL('../src/content/blog', import.meta.url));
const OUT = join(BLOG, '_images');
const REMOTE = /!\[([^\]]*)\]\((https:\/\/substackcdn\.com\/[^)\s]+)\)/g;
/** Code fences and code spans: an image link written there is an example, not an image. */
const CODE = /^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$|(`+)(?!`)[\s\S]*?(?<!`)\2(?!`)/gm;
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

mkdirSync(OUT, { recursive: true });

let copied = 0;
const named = process.argv.slice(2).map((path) => resolve(path));
const posts = named.length > 0
  ? named
  : readdirSync(BLOG).filter((n) => n.endsWith('.md') && !n.startsWith('_')).map((name) => join(BLOG, name));

for (const path of posts) {
  const slug = basename(path).replace(/\.md$/, '');
  const source = readFileSync(path, 'utf8');
  const code = [...source.matchAll(CODE)].map((m) => [m.index, m.index + m[0].length]);
  const inCode = (at) => code.some(([start, end]) => at >= start && at < end);
  const matches = [...source.matchAll(REMOTE)].filter((m) => !inCode(m.index));
  if (!matches.length) continue;

  // Rewritten from the end by position, so an identical link in code is never touched.
  let next = source;
  for (const { 0: whole, 1: alt, 2: url, index } of matches.reverse()) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${slug}: HTTP ${response.status} for ${url}`);
    const type = (response.headers.get('content-type') || '').split(';')[0];
    const ext = EXT[type];
    if (!ext) throw new Error(`${slug}: unexpected content type ${type} for ${url}`);

    // Named from the URL, not its position: a rerun on a post that already has
    // local images must never point a new image at an older file.
    const file = `${slug}-${createHash('sha256').update(url).digest('hex').slice(0, 12)}.${ext}`;
    if (!existsSync(join(OUT, file))) {
      writeFileSync(join(OUT, file), Buffer.from(await response.arrayBuffer()));
    }
    next = `${next.slice(0, index)}![${alt}](./_images/${file})${next.slice(index + whole.length)}`;
    copied += 1;
    console.log(`  ${file}`);
  }
  writeFileSync(path, next);
}

console.log(`\n${copied} image(s) now served from this site.`);
