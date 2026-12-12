import { error } from '@sveltejs/kit';
import { guides, notes } from '../../../../../src/data/wiki';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => notes.map(({ slug }) => ({ slug }));

export const load: PageServerLoad = ({ params }) => {
	const note = notes.find((item) => item.slug === params.slug);
	if (!note) error(404);
	const guide = guides.find((item) => item.slug === note.guide);
	const next = notes.find((item) => item.slug === note.related);
	if (!guide || !next) throw new Error('Broken reading path for ' + note.slug);
	return { note, guide, next, backlinks: notes.filter((item) => item.related === note.slug) };
};
