import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { measure } from './check-budget.mjs';

const gz = (text) => gzipSync(text, { level: 9 }).length;

test('counts the page, what it links, and every chunk those scripts import, once each', () => {
	const dir = mkdtempSync(join(tmpdir(), 'app-budget-'));
	const html = `<!doctype html>
<link href="./_app/entry/start.js" rel="modulepreload">
<link rel="stylesheet" href="./_app/style.css">
<link rel="icon" href="data:image/svg+xml,ignored">
<link rel="preconnect" href="https://example.com">
<script src="https://example.com/remote.js"></script>
<script>import("./_app/entry/start.js").then(() => import("./_app/entry/app.js"));</script>`;
	const files = {
		'index.html': html,
		'_app/style.css': 'body{margin:0}',
		'_app/entry/start.js': 'import{a}from"../chunks/shared.js";export const s=a;',
		'_app/entry/app.js':
			'import"../chunks/shared.js";export const lazy=()=>import("../chunks/lazy.js");',
		'_app/chunks/shared.js': 'export const a=1;',
		'_app/chunks/lazy.js': 'export default 2;',
		'_app/chunks/unused.js': 'export default "never linked";'
	};
	try {
		for (const [path, text] of Object.entries(files)) {
			mkdirSync(join(dir, path, '..'), { recursive: true });
			writeFileSync(join(dir, path), text);
		}
		const result = measure(dir);
		assert.deepEqual(result.files, [
			'_app/chunks/lazy.js',
			'_app/chunks/shared.js',
			'_app/entry/app.js',
			'_app/entry/start.js',
			'_app/style.css'
		]);
		const counted = ['index.html', ...result.files];
		assert.equal(
			result.bytes,
			counted.reduce((n, path) => n + gz(files[path]), 0)
		);
	} finally {
		rmSync(dir, { recursive: true });
	}
});
