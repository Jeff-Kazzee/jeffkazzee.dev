import { projects } from '#lib/server/projects.js';
import { homepageSlugs, requireHomepageProject } from '../../../src/lib/homepage-projects';

export function load() {
	const products = homepageSlugs.map((slug) => {
		const project = requireHomepageProject(
			slug,
			projects.find((entry) => entry.slug === slug)
		);
		const { title, path, liveUrl, releaseUrl, repoUrl } = project;
		return { title, path, liveUrl, releaseUrl, repoUrl, slug };
	});
	return { products };
}
