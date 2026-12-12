/**
 * Fails when the prerendered home page gets heavy.
 *
 * Counts the code a first visit can reach: the HTML, every stylesheet and
 * script it links or preloads, and every chunk those scripts import,
 * statically or with import(). Files are counted gzipped, the way they
 * travel. Lazy chunks are counted too, so the number errs high. The limit
 * matches the Astro site's code budget in ../scripts/check-budget.mjs, so
 * the two can be compared before cutover. Count local fonts and each phone
 * illustration at their encoded sizes, including images below the fold.
 *
 *     node scripts/check-budget.mjs [build directory]
 */

import { readFileSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/** HTML + CSS + JS, gzipped. */
export const CODE_BUDGET_KB = 60;
const limits = { code: CODE_BUDGET_KB, fonts: 60, heroPhone: 140, total: 240 };

const TAG = /<(link|script)\b[^>]*>/gi;
// `import "x"`, `import x from "x"`, `export ... from "x"` and `import("x")`,
// in any of the three quote styles. Vite writes import() with backticks.
const IMPORT = /(?:\bimport\s*\(?|\bfrom)\s*(["'`])(\.{1,2}\/[^"'`]+)\1/g;

const gz = (data) => gzipSync(data, { level: 9 }).length;
const attr = (tag, name) =>
	tag
		.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'))
		?.slice(1)
		.find(Boolean);
const imports = (code) => [...code.matchAll(IMPORT)].map((m) => m[2]);

/** The stylesheets and scripts an HTML page links, preloads or imports inline. */
export function references(html) {
	const urls = [];
	for (const [tag, name] of html.matchAll(TAG)) {
		if (name.toLowerCase() === 'script') {
			urls.push(attr(tag, 'src'));
			continue;
		}
		const rel = attr(tag, 'rel')?.toLowerCase();
		const as = attr(tag, 'as')?.toLowerCase();
		const code =
			rel === 'stylesheet' ||
			rel === 'modulepreload' ||
			(rel === 'preload' && (as === 'script' || as === 'style'));
		if (code) urls.push(attr(tag, 'href'));
	}
	return [...urls, ...imports(html)].filter(Boolean);
}

/** Gzipped bytes of `page` and the styles and scripts it reaches, inside `dir`. */
export function measure(dir, page = 'index.html') {
	const html = readFileSync(join(dir, page), 'utf8');
	const local = (url) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url);
	const resolve = (from, url) => {
		const path = url.split(/[?#]/)[0];
		return path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(from), path);
	};

	const files = new Set();
	const visit = (path) => {
		if (files.has(path)) return;
		files.add(path);
		if (!/\.m?js$/.test(path)) return;
		for (const spec of imports(readFileSync(join(dir, path), 'utf8'))) visit(resolve(path, spec));
	};
	for (const url of references(html)) if (local(url)) visit(resolve(page, url));

	const bytes = gz(html) + [...files].reduce((n, path) => n + gz(readFileSync(join(dir, path))), 0);
	const size = (path) => statSync(join(dir, path)).size;
	const fontPaths = new Set();
	const addFont = (from, url) => {
		if (url && local(url) && /\.woff2(?:[?#]|$)/i.test(url)) fontPaths.add(resolve(from, url));
	};
	for (const [tag] of html.matchAll(TAG)) {
		if (attr(tag, 'as') === 'font') addFont(page, attr(tag, 'href'));
	}
	for (const file of files) {
		if (!file.endsWith('.css')) continue;
		const css = readFileSync(join(dir, file), 'utf8');
		for (const [, url] of css.matchAll(/url\(\s*['"]?([^'"\s)]+)/gi)) addFont(file, url);
	}
	const fonts = [...fontPaths].reduce((sum, path) => sum + size(path), 0);

	// The first image is the hero. Use the phone source inside a picture,
	// then take the largest single candidate per image for high-density phones.
	const images = [];
	for (const [block] of html.matchAll(/<picture\b[^>]*>[\s\S]*?<\/picture>|<img\b[^>]*>/gi)) {
		const phone = [...block.matchAll(/<source\b[^>]*>/gi)].find(([tag]) =>
			attr(tag, 'media')?.includes('max-width')
		);
		const tag = phone?.[0] ?? block.match(/<img\b[^>]*>/i)?.[0] ?? '';
		const candidates = (attr(tag, 'srcset') || attr(tag, 'src') || '')
			.split(',')
			.map((entry) => entry.trim().split(/\s+/)[0])
			.filter((url) => url && local(url));
		images.push(Math.max(0, ...candidates.map((url) => size(resolve(page, url)))));
	}
	const total = bytes + fonts + images.reduce((sum, image) => sum + image, 0);
	return { bytes, files: [...files].sort(), fonts, heroPhone: images[0] ?? 0, total };
}

/** Whether `bytes` fits the limit, and how much of it is used. */
export function verdict(bytes, limitKb = CODE_BUDGET_KB) {
	const used = bytes / 1024;
	return { ok: used <= limitKb, used, limitKb };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dir =
		process.argv[2] ?? fileURLToPath(new URL('../.svelte-kit/cloudflare', import.meta.url));
	const { bytes: code, files, fonts, heroPhone, total } = measure(dir);
	console.log('App home page budget (first visit, phone)\n');
	let failed = false;
	for (const [key, value] of Object.entries({ code, fonts, heroPhone, total })) {
		const { ok, used, limitKb } = verdict(value, limits[key]);
		failed ||= !ok;
		console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${key} ${used.toFixed(1)} KB of ${limitKb} KB`);
	}
	console.log(`\n  ${files.length} linked or imported code file(s)`);
	if (failed) {
		console.error(
			'\nOver budget. Make it lighter, or raise the limit in app/scripts/check-budget.mjs with a reason.'
		);
		process.exit(1);
	}
}
