// The original guides and essays stay at their published URLs. The combined
// build checks these selections against Astro's published content index.
import { HARNESS_TOOLS } from '../../src/lib/guide-policy.mjs';

export const sections = [
	{ slug: '', label: 'All', path: '/wiki/' },
	{ slug: 'guides', label: 'Guides', path: '/wiki/guides/' },
	{ slug: 'notes', label: 'Field notes', path: '/wiki/notes/' },
	{ slug: 'writing', label: 'Writing', path: '/wiki/writing/' }
];

const tasks = [
	{
		slug: 'browser-verification',
		title: 'Did the Save button work?',
		summary: 'Change a label, reload the page and check what stuck.'
	},
	{
		slug: 'team-worktree',
		title: 'Give two agents separate worktrees',
		summary: 'Start from the same commit. Review each change on its own branch.'
	},
	{
		slug: 'advisor-models',
		title: 'Ask a second model to find a flaw',
		summary: 'Give the reviewer enough evidence to challenge a decision.'
	},
	{
		slug: 'plugin-lab',
		title: 'Test a plugin before you trust it',
		summary: 'Write down what should happen, then check the answer outside the plugin.'
	}
];

export const guides = tasks.map((task) => {
	const tool = HARNESS_TOOLS.find((item) => item.path === '/deepseek-harness/' + task.slug + '/');
	if (!tool) throw new Error('Unknown Wiki guide ' + task.slug);
	return { ...task, path: tool.path, name: tool.title };
});

// A small, deliberate selection. The complete live feed stays at /blog/.
export const writing = [
	{
		path: '/blog/a-company-paid-me-for-guides-i-gave-away/',
		title: 'How I got paid for free guides I wrote about an AI tool'
	},
	{
		path: '/blog/how-to-learn-with-ai-without-getting/',
		title: 'How to learn with AI without getting dumber'
	}
];

// Keep slugs stable across edits. Dates refer to the note, never the linked guide.
export const notes = [
	{
		slug: 'two-versions-of-the-same-page',
		title: 'Why curl and Chrome saw different pages',
		updated: '2026-12-12',
		summary: 'The homepage matched my build byte for byte. Then I asked for HTML.',
		paragraphs: [
			'When I moved this site to Cloudflare, I downloaded the homepage and compared it with the file I’d just built. They matched. Chrome still had a red error in the console.',
			'I’d asked for the right URL. I hadn’t asked for it the way a browser does. In an empty folder, try these two requests against my homepage.'
		],
		example:
			'url=https://jeffkazzee.dev/\nhtml=\'Accept: text/html\'\ncurl -fsS "$url" > a.html\ncurl -fsS -H "$html" \\\n  "$url" > b.html\ndiff -u a.html b.html',
		after: [
			'The second response had one extra script at the bottom. Cloudflare had added its analytics beacon on the way out. The site’s security policy blocked it.',
			'I turned off the injection for these two web addresses and kept the policy. On this homepage the diff should now be empty. If you’re checking a page that changes on every request, look at which lines changed before you draw a conclusion.'
		],
		guide: 'browser-verification',
		related: 'the-missing-file'
	},
	{
		slug: 'the-missing-file',
		title: 'The file my teammate can’t see',
		updated: '2026-12-12',
		summary: 'Two checkouts can agree on a commit and still run different code.',
		paragraphs: [
			'Suppose you fixed a test by adding a small fixture. It passes. A teammate starts from your branch in a new worktree and the test fails with “file not found.”',
			'Before anyone rewrites the test, run these commands in both checkouts.'
		],
		example: 'git rev-parse HEAD\ngit status --short --untracked-files=all',
		after: [
			'The first line tells you which commit each person has. The second can show the fixture sitting in just one checkout with two question marks beside it. Git hasn’t tracked it yet.',
			'If the fixture belongs in the project, include it in the change and run the test again from a clean checkout. If both reports look clean, check the setup instructions. Ignored files, including local configuration, can still differ.'
		],
		guide: 'team-worktree',
		related: 'ask-for-a-counterexample'
	},
	{
		slug: 'ask-for-a-counterexample',
		title: 'Ask for a counterexample',
		updated: '2026-12-12',
		summary: 'A draft can disappear from the site and still turn up in the feed.',
		paragraphs: [
			'When I asked for a second opinion on where the guides should live, the useful part of the answer was a question I could test. Could a draft show up in RSS?',
			'Here’s a way to ask an advisor for that kind of review. Give it the rule and the relevant code, then ask for one way the rule could fail.'
		],
		prompt: true,
		example:
			'A draft must stay private. Here are the page and feed queries. Give me one example that would pass the first check and fail the second. What should I look for in the built files?',
		after: [
			'The advisor only sees the excerpts you send. It can suggest a test. Someone with the checkout still has to run it.',
			'Put a distinctive, harmless phrase in a local draft. Build the site and look for the phrase in the feed, the published content index and the rendered pages. A missing link on the homepage tells you very little about the other ways out.'
		],
		guide: 'advisor-models',
		related: 'two-versions-of-the-same-page'
	}
].map((note) => ({ ...note, path: '/notes/' + note.slug + '/' }));
