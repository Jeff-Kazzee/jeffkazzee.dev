import { projects } from '#lib/server/projects.js';

export function load() {
	const project = projects.find((entry) => entry.slug === 'othernet');
	if (!project?.liveUrl || !project.releaseUrl) throw new Error('Missing Othernet project links');
	const { description, path, liveUrl, releaseUrl } = project;
	return { othernet: { description, path, liveUrl, releaseUrl } };
}
