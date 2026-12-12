import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { CODE_BUDGET_KB, measure, verdict } from './check-budget.mjs';

const script = fileURLToPath(new URL('./check-budget.mjs', import.meta.url));
const gz = (data) => gzipSync(data, { level: 9 }).length;

/** Writes `files` into a fresh directory, runs `fn` on it, then removes it. */
function withSite(files, fn) {
	const dir = mkdtempSync(join(tmpdir(), 'app-budget-'));
	try {
		for (const [path, data] of Object.entries(files)) {
			mkdirSync(join(dir, path, '..'), { recursive: true });
			writeFileSync(join(dir, path), data);
		}
		return fn(dir);
	} finally {
		rmSync(dir, { recursive: true });
	}
}

/** Asserts the walk finds exactly `reached`, and counts each file once. */
function assertReaches(files, reached) {
	withSite(files, (dir) => {
		const result = measure(dir);
		assert.deepEqual(result.files, [...reached].sort());
		assert.equal(
			result.bytes,
			['index.html', ...reached].reduce((n, path) => n + gz(files[path]), 0)
		);
	});
}

// Each case reaches its file one way only, so dropping that way fails the case.
const ways = {
	'a modulepreload link': ['<link href="./a.js" rel="modulepreload">', 'a.js'],
	'a stylesheet link': ['<link rel="stylesheet" href="./a.css">', 'a.css'],
	'a script preload link': ['<link rel="preload" as="script" href="./a.js">', 'a.js'],
	'a single-quoted link': ["<link rel='modulepreload' href='./a.js'>", 'a.js'],
	'a root-relative link': ['<link rel="modulepreload" href="/a.js">', 'a.js'],
	'a script src': ['<script type="module" src="./a.js"></script>', 'a.js'],
	'an inline double-quoted import()': ['<script>import("./a.js")</script>', 'a.js'],
	'an inline backtick import()': ['<script>import(`./a.js`)</script>', 'a.js']
};
for (const [name, [html, file]] of Object.entries(ways)) {
	test(`the page reaches a file through ${name}`, () => {
		assertReaches({ 'index.html': html, [file]: 'x{}', 'unused.js': 'export default 0;' }, [file]);
	});
}

const forms = {
	'a static import with from': 'import{a}from"./b.js";export const s=a;',
	'a side-effect import': 'import"./b.js";',
	'a re-export': 'export{a}from"./b.js";',
	'a single-quoted import': "import { a } from './b.js';\nexport const s = a;",
	'a double-quoted import()': 'export const lazy=()=>import("./b.js");',
	'a backtick import(), as Vite writes it': 'export const lazy=()=>import(`./b.js`);'
};
for (const [name, code] of Object.entries(forms)) {
	test(`a script reaches a chunk through ${name}`, () => {
		assertReaches(
			{
				'index.html': '<link rel="modulepreload" href="./a.js">',
				'a.js': code,
				'b.js': 'export const a=1;',
				'unused.js': 'export default 0;'
			},
			['a.js', 'b.js']
		);
	});
}

test('follows a chain across folders and counts a shared chunk once', () => {
	assertReaches(
		{
			'index.html':
				'<link rel="modulepreload" href="./_app/entry/start.js">' +
				'<script>import("./_app/entry/start.js").then(()=>import(`./_app/entry/app.js`))</script>',
			'_app/entry/start.js': 'import{a}from"../chunks/shared.js";export const s=a;',
			'_app/entry/app.js':
				'import"../chunks/shared.js";export const n=[()=>import(`../nodes/0.js`)];',
			'_app/chunks/shared.js': 'export const a=1;',
			'_app/nodes/0.js': 'import{a}from"../chunks/shared.js";export default a;',
			'_app/chunks/unused.js': 'export default "never linked";'
		},
		['_app/chunks/shared.js', '_app/entry/app.js', '_app/entry/start.js', '_app/nodes/0.js']
	);
});

test('survives two chunks that import each other', () => {
	assertReaches(
		{
			'index.html': '<link rel="modulepreload" href="./a.js">',
			'a.js': 'import{b}from"./b.js";export const a=()=>b;',
			'b.js': 'import{a}from"./a.js";export const b=()=>a;'
		},
		['a.js', 'b.js']
	);
});

test('resolves a root-relative link from a page in a subfolder', () => {
	const files = {
		'blog/index.html': '<link rel="modulepreload" href="/_app/a.js"><script src="./b.js"></script>',
		'_app/a.js': 'export default 1;',
		'blog/b.js': 'export default 2;'
	};
	withSite(files, (dir) => {
		assert.deepEqual(measure(dir, 'blog/index.html').files, ['_app/a.js', 'blog/b.js']);
	});
});

test('ignores remote scripts, data URLs, icons and other preloads', () => {
	assertReaches(
		{
			'index.html':
				'<link rel="icon" href="data:image/svg+xml,ignored">' +
				'<link rel="icon" href="./favicon.js">' +
				'<link rel="preconnect" href="https://example.com">' +
				'<link rel="preload" as="font" href="./font.js">' +
				'<script src="https://example.com/remote.js"></script>' +
				'<script src="//example.com/remote.js"></script>',
			'favicon.js': 'x',
			'font.js': 'x'
		},
		[]
	);
});

test('the verdict passes at the limit and fails one byte over', () => {
	assert.equal(verdict(CODE_BUDGET_KB * 1024).ok, true);
	assert.equal(verdict(CODE_BUDGET_KB * 1024 + 1).ok, false);
	assert.equal(verdict(2048, 1).ok, false);
	assert.equal(verdict(1536).used, 1.5);
});

test('the command exits 0 under the limit and 1 over it', () => {
	const html = '<script>import(`./a.js`)</script>';
	const run = (dir) => spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });

	const small = withSite({ 'index.html': html, 'a.js': 'export default 1;' }, run);
	assert.equal(small.status, 0);
	assert.match(small.stdout, /PASS/);

	// Random bytes do not compress, so this chunk alone is over the limit. It is
	// reached only through a backtick import(), like a lazy chunk in a real build.
	const heavy = randomBytes((CODE_BUDGET_KB + 4) * 1024).toString('base64');
	const big = withSite({ 'index.html': html, 'a.js': `export default "${heavy}";` }, run);
	assert.equal(big.status, 1);
	assert.match(big.stdout, /FAIL/);
	assert.match(big.stderr, /Over budget/);
});

test('counts local fonts once and the largest phone candidate for each illustration', () => {
	withSite(
		{
			'index.html':
				'<link rel="stylesheet" href="/styles/a.css">' +
				'<link rel="preload" as="font" href="/text.woff2">' +
				'<picture><source media="(max-width: 699px)" srcset="/a.avif 420w, /b.avif 780w">' +
				'<img src="desktop.avif"></picture><img src="lazy.avif" loading="lazy">',
			'styles/a.css': '@font-face{src:url("../text.woff2")}@font-face{src:url(/bold.woff2)}',
			'text.woff2': Buffer.alloc(500),
			'bold.woff2': Buffer.alloc(250),
			'a.avif': Buffer.alloc(300),
			'b.avif': Buffer.alloc(400),
			'desktop.avif': Buffer.alloc(2000),
			'lazy.avif': Buffer.alloc(100)
		},
		(dir) => {
			const result = measure(dir);
			assert.equal(result.fonts, 750);
			assert.equal(result.heroPhone, 400);
			assert.equal(result.total, result.bytes + 750 + 400 + 100);
		}
	);
});

for (const [category, font, hero, extra] of [
	['fonts', 61, 10, 0],
	['heroPhone', 1, 141, 0],
	['total', 55, 120, 70]
]) {
	test('fails when ' + category + ' is over budget despite small code', () => {
		withSite(
			{
				'index.html':
					'<link rel="preload" as="font" href="title.woff2"><img src="hero.avif"><img src="extra.avif">',
				'title.woff2': Buffer.alloc(font * 1024),
				'hero.avif': Buffer.alloc(hero * 1024),
				'extra.avif': Buffer.alloc(extra * 1024)
			},
			(dir) => {
				const run = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
				assert.equal(run.status, 1);
				assert.match(run.stdout, new RegExp('FAIL +' + category));
			}
		);
	});
}
