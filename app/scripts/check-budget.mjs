/**
 * Fails when the prerendered home page gets heavy.
 *
 * Counts the code a first visit downloads: the HTML, every stylesheet and
 * script it links or preloads, and every chunk those scripts import. Files
 * are counted gzipped, the way they travel. The limit matches the Astro
 * site's code budget in ../scripts/check-budget.mjs, so the two can be
 * compared before cutover. Fonts and the hero image join this check when
 * the pages are ported. Raise the limit on purpose, in this file, with a
 * reason.
 *
 *     node scripts/check-budget.mjs
 */

import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

/** HTML + CSS + JS, gzipped. */
export const CODE_BUDGET_KB = 60;

const LINK = /<link\b[^>]*>/g;
const SCRIPT_SRC = /<script\b[^>]*\bsrc="([^"]+)"/g;
const IMPORT = /(?:\bimport\s*\(?|\bfrom)\s*["'](\.{1,2}\/[^"']+\.js)["']/g;

const gz = (data) => gzipSync(data, { level: 9 }).length;

/** Gzipped bytes of `page` and the styles and scripts it reaches, inside `dir`. */
export function measure(dir, page = 'index.html') {
	const html = readFileSync(join(dir, page), 'utf8');
	const resolve = (from, url) => posix.join(posix.dirname(from), url.split('?')[0]);
	const local = (url) => !/^(?:[a-z]+:|\/\/|#)/i.test(url);

	const linked = [...html.matchAll(LINK)]
		.map(([tag]) => tag)
		.filter((tag) => /\brel="(?:stylesheet|modulepreload)"/.test(tag))
		.map((tag) => tag.match(/\bhref="([^"]+)"/)?.[1]);
	const sources = [...html.matchAll(SCRIPT_SRC)].map((m) => m[1]);
	const inline = [...html.matchAll(IMPORT)].map((m) => m[1]);

	const files = new Set();
	const visit = (path) => {
		if (files.has(path)) return;
		files.add(path);
		if (!path.endsWith('.js')) return;
		for (const [, spec] of readFileSync(join(dir, path), 'utf8').matchAll(IMPORT)) {
			visit(resolve(path, spec));
		}
	};
	for (const url of [...linked, ...sources, ...inline]) {
		if (url && local(url)) visit(resolve(page, url));
	}

	const bytes = gz(html) + [...files].reduce((n, path) => n + gz(readFileSync(join(dir, path))), 0);
	return { bytes, files: [...files].sort() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const dir = fileURLToPath(new URL('../.svelte-kit/cloudflare', import.meta.url));
	const { bytes, files } = measure(dir);
	const used = bytes / 1024;
	const ok = used <= CODE_BUDGET_KB;
	console.log('App home page budget (first visit)\n');
	console.log(`  ${ok ? 'PASS' : 'FAIL'}  code ${used.toFixed(1)} KB of ${CODE_BUDGET_KB} KB`);
	console.log(`\n  ${files.length} linked or imported file(s)`);
	if (!ok) {
		console.error(
			'\nOver budget. Make it lighter, or raise the limit in app/scripts/check-budget.mjs with a reason.'
		);
		process.exit(1);
	}
}
