import assert from 'node:assert/strict';
import test from 'node:test';
import { readProject } from '../src/lib/server/read-project.ts';

test('project Markdown uses the Astro defaults for omitted fields', () => {
	const project = readProject([
		'vivary.md',
		'---\ntitle: Vivary\ndescription: A desktop workspace.\ndate: 2026-06-15\n---\n'
	]);
	assert.equal(project.status, 'wip');
	assert.deepEqual(project.stack, []);
	assert.deepEqual(project.tags, []);
	assert.equal(project.archived, false);
	assert.equal(project.order, 99);
});
