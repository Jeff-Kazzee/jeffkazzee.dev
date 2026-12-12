import { availability, SITE } from '../../../src/data/agent-surface.mjs';

export function load() {
	const email = availability.contact.find(({ label }) => label === 'Email')?.href;
	if (!email?.startsWith('mailto:')) throw new Error('Missing public contact address');
	return { email, site: SITE };
}
