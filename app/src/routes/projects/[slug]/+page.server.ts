import { error } from '@sveltejs/kit';
import { projects } from '#lib/server/projects.js';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => projects.map(({ slug }) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
	const index = projects.findIndex((p) => p.slug === params.slug);
	if (index === -1) error(404);
	const project = projects[index];
	const group = projects.filter((p) => p.archived === project.archived);
	const next = group[(group.indexOf(project) + 1) % group.length];
	return { project, next: { title: next.title, path: next.path } };
};
