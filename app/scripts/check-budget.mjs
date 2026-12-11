/**
 * Fails when the prerendered home page gets heavy.
 *
 * Counts the code a first visit can reach: the HTML, every stylesheet and
 * script it links or preloads, and every chunk those scripts import,
 * statically or with import(). Files are counted gzipped, the way they
 * travel. Lazy chunks are counted too, so the number errs high. The limit
 * matches the Astro site's code budget in ../scripts/check-budget.mjs, so
 * the two can be compared before cutover. Fonts and the hero image join
 * this check when the pages are ported. Raise the limit on purpose, in this
 * file, with a reason.
 *
 *     node scripts/check-budget.mjs [build directory]
 */

import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/** HTML + CSS + JS, gzipped. */
export const CODE_BUDGET_KB = 60;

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
	return { bytes, files: [...files].sort() };
}

/** Whether `bytes` fits the limit, and how much of it is used. */
export function verdict(bytes, limitKb = CODE_BUDGET_KB) {
	const used = bytes / 1024;
	return { ok: used <= limitKb, used, limitKb };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dir =
		process.argv[2] ?? fileURLToPath(new URL('../.svelte-kit/cloudflare', import.meta.url));
	const { bytes, files } = measure(dir);
	const { ok, used, limitKb } = verdict(bytes);
	console.log('App home page budget (first visit)\n');
	console.log(`  ${ok ? 'PASS' : 'FAIL'}  code ${used.toFixed(1)} KB of ${limitKb} KB`);
	console.log(`\n  ${files.length} linked or imported file(s)`);
	if (!ok) {
		console.error(
			'\nOver budget. Make it lighter, or raise the limit in app/scripts/check-budget.mjs with a reason.'
		);
		process.exit(1);
	}
}
