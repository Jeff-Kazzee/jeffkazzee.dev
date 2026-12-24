// The words and the sources. The page and its Markdown twin both render from this file,
// so a fact is corrected in one place.
// Inline HTML allowed: <a> and <code>. No em dashes, no semicolons in prose.
// `needs` says what a prompt or a file needs to work: a normal chat, or an agent with access.

export const CHECKED = '2026-12-23';

export const meta = {
	slug: 'boris-cherny-claude-code',
	title: 'Your AI Says It’s Done. Is It?',
	seoTitle: 'Your AI Says It’s Done. Is It? 12 habits from Boris Cherny',
	deck: 'The creator of Claude Code shared twelve habits. Here’s what I’d borrow the next time an AI tells me it fixed something.',
	description: 'Follow a restaurant’s booking site through twelve habits from Boris Cherny, the creator of Claude Code. Learn how to check the work an AI hands back.',
	author: 'Jeff Kazzee',
	published: '2026-12-23',
	thread: 'https://x.com/bcherny/status/2135821781680509089'
};

export const opening = {
	paragraphs: [
		'You ask your AI to fix the booking page so nobody can reserve a table that’s already taken. It says it’s done.',
		'You book table 6 for Friday at 7. Then you book it again.',
		'Both reservations go through.',
		'Boris Cherny created Claude Code, an AI agent that can work on your files and run commands on its own. He works at Anthropic, which sells it. On December 23, he posted <a href="https://x.com/bcherny/status/2135821781680509089">twelve notes on how he uses it now</a>.',
		'The restaurant is made up. If both parties are already in the parking lot, skip to number 4.'
	]
};

/** @type {import('./types').Idea[]} */
export const ideas = [
	{
		n: 1,
		related: [2, 3, 9],
		slug: 'projects',
		short: 'Projects',
		title: 'Give the whole job to one coordinator',
		post: 'https://x.com/bcherny/status/2135821783450460597',
		quote: 'There’s no one size fits all approach',
		problem: 'The owner wants the whole site in German too. Six chat tabs later, you’re trying to remember which one was fixing the menu.',
		boris: [
			'Boris does 95% of his work in Projects, where Claude coordinates other agents and comes back with questions. Many of his coworkers prefer typing commands in a terminal.'
		],
		example: {
			title: 'Will the German fit on the button?',
			body: [
				'The coordinator splits the job three ways and brings you the one question it can’t answer. Two agents send back pull requests, which are proposed changes for you to review. The one checking long German words might just send a screenshot of a button with half a word on it.'
			]
		},
		wrong: [
			'Projects use up your plan faster, so stick to one chat for small fixes. If two agents edit the same file, you may have to untangle their changes. Projects are also still in public beta, and they need github.com for code.'
		],
		anywhere: { text: 'Give each agent its own copy of the files and have them all report back in one place.' },
		docs: [
			{ label: 'Projects', url: 'https://code.claude.com/docs/en/claude-projects' },
			{ label: 'Boris on how he sizes a project', url: 'https://x.com/bcherny/status/2135825307089485913' }
		]
	},
	{
		n: 2,
		related: [1, 3],
		slug: 'cloud',
		short: 'The cloud',
		title: 'Close the laptop',
		post: 'https://x.com/bcherny/status/2135821785723757018',
		quote: 'After a bit of setup, the pain was gone',
		problem: 'The German pages will take all night. Your laptop goes to sleep when you close it, taking the job with it.',
		boris: [
			'About six months ago Boris moved his work to the cloud, and he says he’s left jobs running for hours or even weeks. He still works locally on things like fixing his Wi-Fi.'
		],
		figure: 'cloud',
		example: {
			title: 'Check the first few changes',
			body: [
				'A job in the cloud runs on a rented computer, so it keeps going while yours is shut. That also gives a misunderstanding at 6 p.m. all night to get expensive.'
			]
		},
		wrong: [
			'Agents in a cloud Project don’t inherit the Claude setup on your laptop, and their network access is limited by default. If the booking records sit on a private network, setting up a test copy can take longer than the job.'
		],
		anywhere: { text: 'Codex has cloud tasks too.' },
		docs: [
			{ label: 'Claude Code in the cloud', url: 'https://code.claude.com/docs/en/claude-code-on-the-web' },
			{ label: 'Codex glossary', url: 'https://learn.chatgpt.com/docs/glossary' }
		]
	},
	{
		n: 3,
		related: [2, 4],
		slug: 'autonomy',
		short: 'Permissions',
		title: 'Decide what can run while you’re asleep',
		post: 'https://x.com/bcherny/status/2135821787854422273',
		quote: 'It lets Claude run for much longer without needing you to babysit it.',
		problem: 'At 11 p.m. the agent asks permission to rerun a check. You’re asleep. At breakfast it’s still asking.',
		boris: [
			'Auto mode is on for everything Boris does. A second Claude reviews the actions that need a decision, and when it blocks something harmless, he allows it in <code>/permissions</code>.'
		],
		why: [
			'Anthropic says users approve 97% of permission requests. By the fortieth one, are you still reading?',
			'In a separate Anthropic test, 1,053 paid testers each saw one dangerous prompt. Auto mode got the same commands, and none of them actually ran.'
		],
		tally: [
			{ count: 14, text: 'in 100 caught by people' },
			{ count: 89, text: 'in 100 blocked by auto mode' }
		],
		example: {
			title: 'What would still wait for me',
			body: [
				'For the first week, every request. After that I’d loosen up on an isolated copy of the site and keep control of anything that deletes data or sends money or email.',
				'In a Project, answer the request inside the waiting thread. A yes in the main conversation leaves it waiting. In the terminal, approving a blocked action in <code>/permissions</code> only lets Claude retry it, and the retry can still be blocked. To allow it from now on, add a permission rule.'
			]
		},
		wrong: [
			'Auto mode still missed about one in nine. Your own rules can fail too. Agents in a cloud Project ignore the permission rules in the site’s <code>.claude/settings.json</code>, and a warning you typed in chat can disappear when the conversation gets shortened. I’d withhold live passwords and block publishing through the hosting account.'
		],
		docs: [
			{ label: 'Permission modes', url: 'https://code.claude.com/docs/en/permission-modes' },
			{ label: 'Anthropic’s auto mode test results', url: 'https://claude.com/blog/auto-mode-default-in-claude-code' }
		]
	},
	{
		n: 4,
		related: [5, 9, 10, 12],
		slug: 'verify',
		short: 'Verification',
		title: 'Make it try the same table twice',
		post: 'https://x.com/bcherny/status/2135821789733499201',
		quote: 'Your results will be way better if Claude can verify its work.',
		lead: true,
		problem: 'The agent says it’s done. You book table 6 in English, switch to German and book it again for the same Friday at 7. Two confirmations.',
		boris: [
			'This advice is a year old, and Boris says it still holds up. Have Claude use the app from start to finish, and save the instructions as a skill called <code>verify</code> in <code>.claude/skills/</code>.'
		],
		figure: 'verify',
		example: {
			title: 'The second booking has to fail',
			body: [
				'Here’s a small <code>verify</code> skill. For table 6, I’d switch to German before step 4.'
			],
			after: [
				'My own <a href="https://github.com/Jeff-Kazzee/jeffkazzee.dev/tree/dev/.claude/skills/verify">verify skill for jeffkazzee.dev</a> opens the site in Chrome. Its checklist comes from the production branch, so editing the version under test doesn’t change the answers it’s checked against.'
			],
			code: {
				label: '.claude/skills/verify/SKILL.md',
				text: `---
name: verify
description: Check a change to the booking app by using it.
  Run before calling any page or API change done.
---
1. Run \`docker compose up -d\` and wait for /health.
2. Open /book in a browser. Book a table as a new guest.
3. Reload. The booking must still be there.
4. Try a past date, then a table that's taken.
   Both must be refused.
5. Report the commands, their output and two screenshots.

If a step can't run, say so. Never mark it passed.`
			},
			needs: 'Needs an agent with your files, a browser and Docker.'
		},
		wrong: [
			'The example assumes those commands and pages exist. It also books one guest after another. Two people tapping Book at the same moment need a separate test.',
			'Watch for agents that change the tests to pass or fake the results. <a href="https://x.com/bcherny/status/2135829829660647748">Boris told a reader</a> he no longer splits building and checking between agents. The Claude Code team still uses a fresh reviewer, and I’d keep one for risky changes.'
		],
		anywhere: {
			text: 'Other agents can read skills too. If yours can’t, put the checks in <code>CHECK.md</code> and tell it when to use them.'
		},
		docs: [
			{ label: 'Skills, including verify', url: 'https://code.claude.com/docs/en/skills' },
			{ label: 'Give Claude a check to run', url: 'https://code.claude.com/docs/en/best-practices' },
			{ label: 'Agent Skills format', url: 'https://agentskills.io' }
		]
	},
	{
		n: 5,
		related: [4, 9, 10],
		slug: 'routines',
		short: 'Maintenance',
		title: 'Put one chore on the calendar',
		post: 'https://x.com/bcherny/status/2135821792099041602',
		quote: 'Claude will get what you mean.',
		problem: 'Three weeks later, a guest calls to ask what’s on the menu. The link’s dead and nobody at the restaurant noticed.',
		boris: [
			'Boris asks Claude to schedule weekly chores, like removing unused code or trying odd inputs to find crashes.'
		],
		example: {
			title: 'Which links broke this week?',
			prompt: [
				'Every Monday, check my site for broken links. Fix up to ten. If you can’t tell where a link should go, leave it alone and flag it for me.',
				'If you fixed nothing, open nothing. Otherwise, run the site’s `verify` check. If it fails or you can’t run it, stop and tell me why.',
				'Open one pull request showing each old address beside its replacement.'
			],
			body: [
				'I’d still click each replacement. A perfectly good link can take you to last winter’s menu.'
			],
			needs: 'Needs a scheduled agent with your files and permission to open pull requests.'
		},
		wrong: [
			'Boris says you can be casual about the prompt. I’d follow the docs, which want scheduled instructions to stand on their own and say what counts as done.',
			'Eight jobs can mean eight pull requests every Monday, all under your name. If nobody reads them, turn one off.'
		],
		docs: [
			{ label: 'Scheduled tasks', url: 'https://code.claude.com/docs/en/routines' },
			{ label: 'Codex scheduled tasks', url: 'https://learn.chatgpt.com/docs/automations' }
		]
	},
	{
		n: 6,
		related: [4, 8, 12],
		slug: 'outcomes',
		short: 'Outcomes',
		title: 'Tell it what slow feels like',
		post: 'https://x.com/bcherny/status/2135821793848156191',
		quote: 'just give Claude a high level prompt the way you would a coworker',
		problem: 'The host types “Lee” into the booking search on a phone, and the screen still says “L.” You tell the agent to search less often.',
		boris: [
			'Boris no longer dictates every step. His example gives Claude one weekly job, finding and fixing whatever makes some tests fail now and then.'
		],
		example: {
			title: 'Two ways to ask',
			compare: [
				{
					label: 'Steps',
					text: 'Wait 300ms after I stop typing before searching. Tell me if it feels faster.'
				},
				{
					label: 'Outcome',
					text: 'On a mid-range Android phone with 5,000 bookings loaded, make each letter appear within 50ms. Keep the way search talks to the server unchanged. Show me the timings before and after.',
					needs: 'Needs an agent with your files and a way to test on that phone.'
				}
			],
			body: [
				'The first prompt only delays the search, so you could still be waiting for the e’s. The second measures the delay you noticed.'
			]
		},
		wrong: [
			'Don’t leave out what only you know. If a certain file matters, or records have to move in a certain order, say so.'
		],
		anywhere: {
			prompt: 'Here’s my request. Which parts describe the problem and which parts assume I know the fix?',
			needs: 'Works in a normal chat. Paste your request with it.'
		},
		docs: [
			{ label: 'Write a specific prompt', url: 'https://code.claude.com/docs/en/best-practices' }
		]
	},
	{
		n: 7,
		related: [6, 8],
		slug: 'context',
		short: 'Context',
		title: 'Show it what happened on Friday',
		post: 'https://x.com/bcherny/status/2135821795576156378',
		quote: 'what is the context Claude would have needed to do this better?',
		problem: 'Friday night, bookings are failing, and the agent offers five guesses. It can see the code but can’t read the error log, the site’s record of what went wrong.',
		boris: [
			'When Claude guesses wrong, this is what Boris asks. He keeps it connected to GitHub, Slack and Google Docs, among other tools.'
		],
		example: {
			title: 'What changed at 2:14 p.m.?',
			body: [
				'Give the agent the log and the site’s update history. The German page started failing around the time someone changed how the site looks up tables.',
				'I’d investigate that change first, though the timing alone doesn’t prove it’s the cause.'
			]
		},
		wrong: [
			'Instructions buried in a page or a support ticket can trick an agent into following them. That’s called prompt injection, and every connection gives it another way in. Connect only tools you trust, with read-only access to just the records the agent needs.'
		],
		anywhere: { text: 'Start with whatever you keep pasting in. Claude and Codex can both connect to tools through a shared standard called MCP.' },
		docs: [
			{ label: 'MCP in Claude Code', url: 'https://code.claude.com/docs/en/mcp' },
			{ label: 'Connect the tools Claude needs', url: 'https://code.claude.com/docs/en/best-practices' }
		]
	},
	{
		n: 8,
		related: [6, 9, 10],
		slug: 'principles',
		short: 'Principles',
		title: 'Write down the house rules',
		post: 'https://x.com/bcherny/status/2135821797371326959',
		quote: 'the model does things our way',
		problem: 'The agent adds a pop-up asking guests to join the mailing list. The owner hates pop-ups, but nobody told the agent.',
		boris: [
			'Boris is trying three files in the project’s <code>docs/</code> folder. He finds the security one especially useful, because Claude can get overly cautious when nobody spells out which risks matter.'
		],
		example: {
			title: 'What the owner could have written',
			files: [
				{ name: 'PRODUCT.md', text: 'The host has a guest on the phone. A booking takes four clicks or fewer.' },
				{ name: 'DESIGN.md', text: 'No pop-ups. Keep the corners square and use one orange button per screen.' },
				{ name: 'SECURITY.md', text: 'We trust staff. Check anything guests enter. This plan doesn’t cover someone using an unlocked staff laptop.' }
			],
			needs: 'You can draft these in a normal chat and save the files yourself.'
		},
		wrong: [
			'The docs warn that Claude can ignore written guidance, so use settings to block anything forbidden. Leave sensitive details out of these files, and put someone in charge of removing stale rules.'
		],
		anywhere: {
			text: 'Point to these files in your agent’s instructions, such as <code>AGENTS.md</code> or <code>CLAUDE.md</code>.'
		},
		docs: [
			{ label: 'Rules that can’t have exceptions', url: 'https://code.claude.com/docs/en/best-practices' }
		]
	},
	{
		n: 9,
		related: [1, 4, 8],
		slug: 'review',
		short: 'Review',
		title: 'Get a second look at the Cancel button',
		post: 'https://x.com/bcherny/status/2135821799330050445',
		quote: 'Claude’s reviews are more thorough than a person’s would have been',
		problem: 'A small change lets guests cancel their own bookings. It also lets them cancel anyone else’s.',
		boris: [
			'At Anthropic, Boris says, Claude handles most reviews and approvals, fixes failed checks and works through review comments. He says that eases the workload and improves quality.'
		],
		why: [
			'Google’s 2025 DORA survey linked AI use to teams shipping more changes, with less stable releases.'
		],
		example: {
			title: 'How I’d sort changes by risk',
			tiers: [
				{ risk: 'Low', what: 'Menu typo', who: 'Agent review and passing checks' },
				{ risk: 'Medium', what: 'Search improvements', who: 'Agent review and one person' },
				{ risk: 'High', what: 'Who can cancel a booking or issue a refund', who: 'Agent review and two people' }
			],
			body: [
				'The Claude Code team described a similar system in October, where an agent’s approval can’t fill a person’s slot.',
				'If you work alone, looking again tomorrow helps, but I’d still want a second person for a high-risk change.'
			]
		},
		wrong: [
			'A clean review can miss a bug. I’d ask a fresh agent to skip the style comments and try cancelling another guest’s booking on the test site. Then I’d read its reviews for a month before considering automatic approvals.'
		],
		anywhere: { text: 'In Claude Code, <code>/code-review</code> works on any plan. Codex reviews pull requests too.' },
		docs: [
			{ label: 'How Anthropic reviews code', url: 'https://claude.dev/blog/solving-code-review-at-anthropic/' },
			{ label: 'Code Review', url: 'https://code.claude.com/docs/en/code-review' },
			{ label: 'DORA 2025', url: 'https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report' }
		]
	},
	{
		n: 10,
		related: [4, 5, 8],
		slug: 'numbers',
		short: 'Numbers',
		title: 'Put a size limit on the page',
		post: 'https://x.com/bcherny/status/2135821801209184764',
		quote: 'keep iterating and testing till you hit that',
		problem: 'Someone uploads a giant photo of the dining room. On a phone you can watch the chairs arrive.',
		boris: [
			'In one of Boris’s examples, a page has to load in under 500 milliseconds after a tap. He links this to number 4 because Claude has to measure each change.'
		],
		figure: 'improve',
		example: {
			title: 'My home page gets 240 KB',
			body: [
				'That’s the budget for jeffkazzee.dev on a phone. A check estimates the size from the built files and fails when it’s over. I’d try the same limit on the restaurant’s page.',
				'After shrinking the photo, measure the page again, then complete a booking to make sure nothing broke.'
			]
		},
		wrong: [
			'An empty page could beat 500 milliseconds, and checks run faster if you skip half of them, so say what has to keep working. Test on the kind of phone your guests use, and stop when nobody can tell the difference.'
		],
		docs: [
			{ label: 'This site’s budget check', url: 'https://github.com/Jeff-Kazzee/jeffkazzee.dev/blob/dev/app/scripts/check-budget.mjs' }
		]
	},
	{
		n: 11,
		related: [9, 12],
		slug: 'explain',
		short: 'Explanation',
		title: 'Follow one tap on Book',
		post: 'https://x.com/bcherny/status/2135821803000156538',
		quote: 'It feels like pairing with someone on a whiteboard.',
		problem: '“What happens after I tap Book?” the owner asks. “When does table 6 disappear for everyone else?” You don’t know.',
		boris: [
			'When code is new to him, Boris asks Claude to explain it with an interactive page or a video. He asks about the decisions behind it, then shares the explanation in reviews and design discussions.'
		],
		example: {
			title: 'Draw the path of one reservation',
			prompt: [
				'Make a page tracing one booking from the tap to the saved record. Show when the table becomes unavailable. Name the file at each step. Flag the three decisions that would be hardest to undo and show the alternatives.'
			],
			body: [
				'I’d check three claims against the files, starting with the one about table 6.'
			],
			needs: 'Needs an agent with your files.'
		},
		wrong: [
			'A convincing drawing can be wrong, and the next change can make it stale. Check who can see it before sharing how your site works.'
		],
		docs: [
			{ label: 'Artifacts', url: 'https://code.claude.com/docs/en/artifacts' }
		]
	},
	{
		n: 12,
		related: [4, 6, 11],
		slug: 'ambition',
		short: 'Ambition',
		title: 'Ask it to keep the fix working',
		post: 'https://x.com/bcherny/status/2135821804933611812',
		quote: 'just try again in a month or two',
		problem: 'You’re still handing over one booking bug at a time. Who’s checking that Friday’s fix survives Monday’s changes?',
		boris: [
			'Boris thinks people keep asking for what worked when they started. He suggests a bigger job, like having Claude monitor a whole queue of bugs and verify each fix, while you stay involved in major design decisions.'
		],
		example: {
			title: 'One request at three sizes',
			ladder: [
				{ text: 'Fix the double booking for table 6 and show me the second attempt failing.', needs: 'Needs an agent with your files and a test site.' },
				{
					text: 'Fix every booking bug reported this month. Reproduce each one first and add a check that catches it.',
					needs: 'Needs the bug reports too.'
				},
				{
					text: 'Run the checks weekly and fix any bug that comes back. Ask me about design decisions.',
					needs: 'Needs all of that on a schedule.'
				}
			],
			body: [
				'I’d try the next size up. Keep a dated list of what fails, then retry it in two months and with each new model.'
			]
		},
		wrong: [
			'Set a spending limit, and ask for small pull requests so you don’t get four thousand lines to review at once. If you haven’t decided who can cancel a booking, a better model won’t settle it.'
		],
		docs: [
			{ label: 'Best practices, on asking for the fuller version', url: 'https://code.claude.com/docs/en/best-practices' }
		]
	}
];

export const system = {
	title: 'How the habits fit together',
	order: {
		title: 'The order I’d try them in',
		steps: [
			{ ideas: [4], text: 'Make sure the check catches a double booking.' },
			{ ideas: [8, 7, 6], text: 'Give the agent the house rules and the information it needs, then say what success looks like.' },
			{ ideas: [2, 3], text: 'Move to a disposable copy before loosening approvals.' },
			{ ideas: [9, 1], text: 'Automate review before adding agents.' },
			{ ideas: [5, 10], text: 'Schedule one chore with a measurable target.' },
			{ ideas: [11, 12], text: 'Get an explanation when you need one, and try a bigger job once the checks hold.' }
		]
	}
};

export const checklist = {
	title: 'Before I take “done” for an answer',
	intro: 'Pick one project. Start with the first box you can’t tick.',
	groups: [
		{
			title: 'Before handing it over',
			items: [
				{ text: 'A check follows a guest through the site and catches a double booking.', idea: 4 },
				{ text: 'The files explain who the site serves, how it looks and which risks matter.', idea: 8 },
				{ text: 'The agent can see what I’d usually paste in, read-only where possible.', idea: 7 },
				{ text: 'I’ve said what success looks like and what must stay the same.', idea: 6 }
			]
		},
		{
			title: 'Before walking away',
			items: [
				{ text: 'I can throw away the machine.', idea: 2 },
				{ text: 'Settings the agent can’t change block forbidden actions.', idea: 3 },
				{ text: 'I’ve set a spending limit.', idea: 12 }
			]
		},
		{
			title: 'Before publishing',
			items: [
				{ text: 'Someone or something else reviewed the change.', idea: 9 },
				{ text: 'I’ve seen the actual check results.', idea: 4 },
				{ text: 'Two people approved any high-risk change to login, payments, data or how updates go live.', idea: 9 },
				{ text: 'I can explain what changed.', idea: 11 }
			]
		},
		{
			title: 'Every month',
			items: [
				{ text: 'Someone read every scheduled pull request, or I turned off a job.', idea: 5 },
				{ text: 'I checked what we gave up to hit each target.', idea: 10 },
				{ text: 'I retried a job that failed before.', idea: 12 }
			]
		}
	]
};

export const limits = {
	title: 'What I couldn’t confirm',
	items: [
		'The 95% figure, the weeks-long jobs and the claims about review quality come from Boris. The auto mode figures come from Anthropic. I couldn’t verify any of them independently.',
		'I checked the docs on December 23, 2026. Claude Code’s cloud scheduled tasks were still in research preview.'
	]
};

export const colophon = 'Written with help from GPT and Claude. Illustrated with Claude. Anthropic and Boris Cherny had no part in it.';

/** @type {{ group: string, items: { label: string, url: string }[] }[]} */
export const sources = [
	{
		group: 'The thread',
		items: [
			{ label: 'Boris Cherny, “This is how I use Claude Code today,” December 23, 2026', url: 'https://x.com/bcherny/status/2135821781680509089' },
			{ label: 'Post 1, projects', url: 'https://x.com/bcherny/status/2135821783450460597' },
			{ label: 'Post 2, the cloud', url: 'https://x.com/bcherny/status/2135821785723757018' },
			{ label: 'Post 3, permissions', url: 'https://x.com/bcherny/status/2135821787854422273' },
			{ label: 'Post 4, verification', url: 'https://x.com/bcherny/status/2135821789733499201' },
			{ label: 'Post 5, maintenance', url: 'https://x.com/bcherny/status/2135821792099041602' },
			{ label: 'Post 6, outcomes', url: 'https://x.com/bcherny/status/2135821793848156191' },
			{ label: 'Post 7, context', url: 'https://x.com/bcherny/status/2135821795576156378' },
			{ label: 'Post 8, principles', url: 'https://x.com/bcherny/status/2135821797371326959' },
			{ label: 'Post 9, review', url: 'https://x.com/bcherny/status/2135821799330050445' },
			{ label: 'Post 10, numbers', url: 'https://x.com/bcherny/status/2135821801209184764' },
			{ label: 'Post 11, explanation', url: 'https://x.com/bcherny/status/2135821803000156538' },
			{ label: 'Post 12, ambition', url: 'https://x.com/bcherny/status/2135821804933611812' },
			{ label: 'Reply on project size', url: 'https://x.com/bcherny/status/2135825307089485913' },
			{ label: 'Reply on separate checking agents', url: 'https://x.com/bcherny/status/2135829829660647748' }
		]
	},
	{
		group: 'Anthropic',
		items: [
			{ label: 'Projects', url: 'https://code.claude.com/docs/en/claude-projects' },
			{ label: 'Claude Code in the cloud', url: 'https://code.claude.com/docs/en/claude-code-on-the-web' },
			{ label: 'Permission modes', url: 'https://code.claude.com/docs/en/permission-modes' },
			{ label: 'Skills', url: 'https://code.claude.com/docs/en/skills' },
			{ label: 'Scheduled tasks, formerly routines', url: 'https://code.claude.com/docs/en/routines' },
			{ label: 'Best practices', url: 'https://code.claude.com/docs/en/best-practices' },
			{ label: 'MCP', url: 'https://code.claude.com/docs/en/mcp' },
			{ label: 'Code Review', url: 'https://code.claude.com/docs/en/code-review' },
			{ label: 'Review locally with /code-review', url: 'https://code.claude.com/docs/en/code-review-local' },
			{ label: 'Artifacts', url: 'https://code.claude.com/docs/en/artifacts' },
			{ label: 'Auto mode is now the default, August 7, 2026', url: 'https://claude.com/blog/auto-mode-default-in-claude-code' },
			{ label: 'Solving code review at Anthropic, October 15, 2026', url: 'https://claude.dev/blog/solving-code-review-at-anthropic/' }
		]
	},
	{
		group: 'Elsewhere',
		items: [
			{
				label: 'DORA 2025, State of AI-assisted Software Development',
				url: 'https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report'
			},
			{ label: 'OpenAI Codex glossary', url: 'https://learn.chatgpt.com/docs/glossary' },
			{ label: 'OpenAI Codex scheduled tasks', url: 'https://learn.chatgpt.com/docs/automations' },
			{ label: 'Agent Skills format', url: 'https://agentskills.io' },
			{ label: 'The verify skill behind jeffkazzee.dev', url: 'https://github.com/Jeff-Kazzee/jeffkazzee.dev/tree/dev/.claude/skills/verify' }
		]
	}
];
