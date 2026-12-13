import { readProject } from './read-project.js';

// Astro validates the collection and builds the Markdown twins and API.
// Read those same tracked files at prerender time, without a running API.
const sources = import.meta.glob<string>('../../../../src/content/projects/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

export const projects = Object.entries(sources)
	.map(readProject)
	.sort((a, b) => a.order - b.order);
