import { parse } from 'yaml';
import { marked } from 'marked';

// Astro validates the collection and builds the Markdown twins and API.
// Read those same tracked files at prerender time, without a running API.
const sources = import.meta.glob<string>('../../../../src/content/projects/*.md', {
	eager: true,
	query: '?raw',
	import: 'default'
});

type Frontmatter = {
	title: string;
	description: string;
	status: string;
	order?: number;
	archived?: boolean;
	stack: string[];
	liveUrl?: string;
	repoUrl?: string;
	releaseUrl?: string;
	screenshots?: { src: string; alt: string }[];
};

function readProject([file, source]: [string, string]) {
	const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
	if (!parts) throw new Error('Missing project front matter in ' + file);
	const entry: Frontmatter = parse(parts[1]);
	const slug = file.split('/').pop()!.slice(0, -3);
	return {
		...entry,
		slug,
		path: '/projects/' + slug + '/',
		archived: entry.archived || entry.status === 'deprecated',
		// Only repository-owned Markdown is rendered here, never remote input.
		// Relative links in the articles point into the assembled Astro site.
		html: marked
			.parse(parts[2], { async: false })
			.replaceAll('<a href="/', '<a rel="external" href="/')
	};
}

export const projects = Object.entries(sources)
	.map(readProject)
	.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
