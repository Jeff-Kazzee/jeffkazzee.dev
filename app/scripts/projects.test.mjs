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

test('a featured project needs a verification date even without a shelf', async () => {
	const { requireHomepageProject } = await import('../../src/lib/homepage-projects.ts');
	const project = {
		featured: true,
		repoUrl: 'https://example.org/repo',
		releaseUrl: 'https://example.org/release'
	};
	for (const verified of [undefined, '2026-02-30', 'invalid', new Date(NaN)]) {
		assert.throws(
			() => requireHomepageProject('ps5-agent-remote', { ...project, verified }),
			/verification date/
		);
	}
	for (const verified of ['2026-12-30', new Date('2026-12-30')]) {
		assert.doesNotThrow(() => requireHomepageProject('ps5-agent-remote', { ...project, verified }));
		assert.throws(() => requireHomepageProject('lala', { ...project, verified }), /links/);
		assert.throws(
			() => requireHomepageProject('ps5-agent-remote', { ...project, verified, archived: true }),
			/active/
		);
	}
});
