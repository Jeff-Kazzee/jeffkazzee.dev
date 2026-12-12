import { projects } from '#lib/server/projects.js';

export function load() {
	const list = projects.map(({ title, slug, description, path, status, archived }) => ({
		title,
		slug,
		description,
		path,
		status,
		archived
	}));
	return { selected: list.filter((p) => !p.archived), earlier: list.filter((p) => p.archived) };
}
