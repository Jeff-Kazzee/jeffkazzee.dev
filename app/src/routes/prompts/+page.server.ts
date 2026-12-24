import { marked, type Tokens } from 'marked';
import source from '../../../../src/data/prompts.md?raw';

// The download is the source. Each numbered heading has an outcome,
// a fenced prompt and a short editorial note.
const topics = {
	Decisions: [1, 2, 3, 4, 5, 6],
	'AI setup': [7, 8, 9, 10, 11],
	Engineering: [12, 13, 14, 15],
	Learning: [17, 19],
	Projects: [16, 18, 20]
};

export function load() {
	const tokens = marked.lexer(source).filter((token) => token.type !== 'space');
	const prompts = tokens.flatMap((token, i) => {
		if (token.type !== 'code') return [];
		const heading = tokens[i - 2],
			outcome = tokens[i - 1],
			note = tokens[i + 1];
		const match = heading?.type === 'heading' && /^(\d+)\. (.+)$/.exec(heading.text);
		if (!match || outcome.type !== 'paragraph' || note?.type !== 'paragraph') {
			throw new Error('Expected a numbered prompt with an outcome and an editorial note');
		}
		const [, number, title] = match;
		const group = Object.entries(topics).find(([, ids]) => ids.includes(Number(number)))?.[0];
		if (!group) throw new Error('Missing topic for prompt ' + number);
		return [
			{
				number,
				title,
				group,
				outcome: outcome.text,
				body: token.text.replace(/([^\n])\n(?=[^\n])/g, '$1 '),
				note: note.text.replace(/^\*\*.+?\*\*\s+/, '').replaceAll('`', '')
			}
		];
	});
	const ids = new Set(prompts.map((p) => p.number));
	if (ids.size !== prompts.length || !ids.has('03')) throw new Error('Check prompt numbers');
	const order = tokens.find(
		(t): t is Tokens.Table => t.type === 'table' && t.header[1]?.text === 'Suggested order'
	);
	if (order?.type !== 'table') throw new Error('Missing prompt sequences');
	const sequences = order.rows.map(([goal, steps]) => ({
		goal: goal.text,
		links: steps.tokens.flatMap((t) => {
			if (t.type !== 'link') return [];
			const number = t.text.split(' ')[0];
			if (!ids.has(number)) throw new Error('Invalid prompt link ' + t.text);
			return [{ number, label: t.text }];
		})
	}));
	return { topics: Object.keys(topics), prompts, sequences };
}
