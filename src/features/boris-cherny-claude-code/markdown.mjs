// The Markdown twin, for people and agents who want the text. Same data as the page.
import { meta, opening, ideas, system, checklist, limits, colophon, sources, CHECKED } from './content.mjs';

/** @param {string} html */
const md = (html) => html.replace(/<a href="([^"]+)">(.*?)<\/a>/g, '[$2]($1)').replace(/<\/?code>/g, '`');
/** @param {string[]} list */
const all = (list) => list.map(md).join('\n\n');
/** @param {string[]} text */
const quoted = (text) => text.map((p) => '> ' + p).join('\n>\n');
/** @param {string | undefined} needs */
const needed = (needs) => (needs ? [`*${needs}*`] : []);

/** @param {import('./types').Example} e */
function example(e) {
	const out = [`### ${e.title}`];
	for (const c of e.compare ?? []) out.push(`${c.label}:`, quoted([c.text]), ...needed(c.needs));
	if (e.files) out.push(e.files.map((f) => `- \`${f.name}\`: ${md(f.text)}`).join('\n'), ...needed(e.needs));
	if (e.tiers) out.push(['| Risk | What’s in it | Who reads it |', '| --- | --- | --- |', ...e.tiers.map((t) => `| ${t.risk} | ${t.what} | ${t.who} |`)].join('\n'));
	if (e.ladder) out.push(e.ladder.map((l, i) => [`${i + 1}. ${l.text}`, ...needed(l.needs).map((n) => '   ' + n)].join('\n\n')).join('\n\n'));
	if (e.prompt) out.push(quoted(e.prompt), ...needed(e.needs));
	if (e.body) out.push(all(e.body));
	if (e.code) out.push(`\`${e.code.label}\``, '```\n' + e.code.text + '\n```', ...needed(e.needs));
	if (e.after) out.push(all(e.after));
	return out;
}

export function toMarkdown() {
	const out = [
		`# ${meta.title}`,
		meta.deck,
		`By ${meta.author}. Published ${meta.published}. Sources checked ${CHECKED}. [The original thread](${meta.thread})`,
		all(opening.paragraphs)
	];
	for (const i of ideas) {
		out.push(`## ${i.n}. ${i.title}`, md(i.problem), `**What Boris said** ([his post](${i.post})): ${all(i.boris)}`, `> “${i.quote}” (Boris Cherny)`);
		if (i.why) out.push(`**Why it matters:** ${all(i.why)}`);
		if (i.tally) out.push(i.tally.map((t) => `- ${t.count} ${t.text}`).join('\n'));
		out.push(...example(i.example), `**Where it goes wrong:** ${all(i.wrong)}`);
		if (i.anywhere?.text) out.push(`**With any agent:** ${md(i.anywhere.text)}`);
		if (i.anywhere?.prompt) out.push('**With any agent:**', quoted([i.anywhere.prompt]), ...needed(i.anywhere.needs));
		out.push(`Read more: ${i.docs.map((d) => `[${d.label}](${d.url})`).join(', ')}`);
	}
	out.push(`## ${system.title}`, `### ${system.order.title}`, system.order.steps.map((s, n) => `${n + 1}. (${s.ideas.join(', ')}) ${s.text}`).join('\n'));
	out.push(`## ${checklist.title}`, checklist.intro);
	for (const g of checklist.groups) out.push(`### ${g.title}`, g.items.map((t) => `- [ ] ${t.text} (${t.idea})`).join('\n'));
	out.push(`## ${limits.title}`, limits.items.map((t) => `- ${t}`).join('\n'), '## Sources');
	for (const g of sources) out.push(`### ${g.group}`, g.items.map((s) => `- [${s.label}](${s.url})`).join('\n'));
	out.push(colophon);
	return out.join('\n\n') + '\n';
}
