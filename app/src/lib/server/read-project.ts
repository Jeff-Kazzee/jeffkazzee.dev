import { parse } from 'yaml';
import { marked } from 'marked';

type Frontmatter = {
	title: string;
	description: string;
	date: string;
	tags?: string[];
	status?: string;
	order?: number;
	archived?: boolean;
	featured?: boolean;
	verified?: string;
	stack?: string[];
	liveUrl?: string;
	repoUrl?: string;
	releaseUrl?: string;
};

export function readProject([file, source]: [string, string]) {
	const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(source);
	if (!parts) throw new Error('Missing project front matter in ' + file);
	const entry: Frontmatter = parse(parts[1]);
	const slug = file.split('/').pop()!.slice(0, -3);
	return {
		...entry,
		// Match the optional fields in the Astro projects collection.
		status: entry.status ?? 'wip',
		stack: entry.stack ?? [],
		tags: entry.tags ?? [],
		order: entry.order ?? 99,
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
