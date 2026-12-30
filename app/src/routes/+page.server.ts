import { projects } from '#lib/server/projects.js';

export function load() {
	const products = ['lala', 'ps5-agent-remote'].map((slug) => {
		const project = projects.find((entry) => entry.slug === slug);
		if (!project?.repoUrl || !project.releaseUrl || (slug === 'lala' && !project.liveUrl))
			throw new Error('Missing project links for ' + slug);
		const { title, path, liveUrl, releaseUrl, repoUrl } = project;
		return { title, path, liveUrl, releaseUrl, repoUrl, slug };
	});
	return { products };
}
