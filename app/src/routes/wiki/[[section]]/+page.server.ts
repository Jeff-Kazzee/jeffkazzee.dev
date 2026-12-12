import { error } from '@sveltejs/kit';
import { sections } from '../../../../../src/data/wiki';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () =>
	sections.map(({ slug }) => (slug ? { section: slug } : {}));

export const load: PageServerLoad = ({ params }) => {
	const section = sections.find((item) => item.slug === (params.section ?? ''));
	if (!section) error(404);
	return { section };
};
