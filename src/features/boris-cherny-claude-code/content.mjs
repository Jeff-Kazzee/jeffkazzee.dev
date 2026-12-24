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
		'Boris Cherny created Claude Code in 2024. It’s an AI agent, a tool that can work on your files and run commands on its own. On December 23, 2026, he posted <a href="https://x.com/bcherny/status/2135821781680509089">twelve notes on how he uses it now</a>.',
		'I’ll take them in his order, using one made-up restaurant. If both parties are already in the parking lot, skip to number 4.'
	],
	key: { boris: 'My summary, with a link to Boris’s post.', ours: 'My examples and warnings. Don’t blame him for these.' },
	disclosure: 'Boris works at Anthropic, which sells Claude Code. I don’t know his usage limits. Yours may affect what you can try.'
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
		problem: 'The owner wants the whole site in German too. You’ve outgrown one chat. Six tabs later, you’re trying to remember which one was fixing the menu.',
		boris: [
			'Boris does 95% of his work in Projects, where Claude coordinates other agents and comes back with questions. The rest goes to Claude Tag in Slack. Many coworkers prefer typing commands in a terminal.'
		],
		example: {
			title: 'Will the German fit on the button?',
			body: [
				'One agent pulls out the text while another builds the language switch. A third checks whether long German words fit on a phone.',
				'You decide whether German addresses start with <code>/de/</code>. Agents can send back pull requests, proposed changes for you to review. The third might just send a screenshot of a button with half a word on it.'
			]
		},
		wrong: [
			'Projects use up your plan faster. Stick to one chat for small fixes. If agents edit the same file, you may have to untangle their changes.'
		],
		status: 'Projects are in public beta and rolling out gradually on individual plans. For code, you need push access to the project on github.com and the Claude GitHub App installed there.',
		anywhere: { text: 'Give each agent a separate working copy. Have them all report back in one place.' },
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
			'Boris moved his work to the cloud about six months ago. He says he’s left jobs running for hours or even weeks. He still works locally on things like fixing his Wi-Fi.'
		],
		figure: 'cloud',
		example: {
			title: '40 checks fail before dinner',
			body: [
				'In the cloud, the agent gets its own copy of the site on another computer. It can rerun those checks while your laptop’s shut.'
			]
		},
		wrong: [
			'Cloud Project threads don’t inherit the Claude setup on your laptop. Anthropic limits network access by default. If booking records sit on a private network, setting up a test copy can take longer than the job.',
			'Check the first few changes. A misunderstanding at 6 p.m. has all night to get expensive.'
		],
		anywhere: { text: 'Codex has cloud tasks too. Use a machine you can throw away. Leave personal files and passwords off it.' },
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
			'Boris says he uses auto mode for everything. A second Claude reviews actions that need a decision. When it blocks something harmless, he opens <code>/permissions</code>.'
		],
		why: [
			'Anthropic says users approve 97% of permission requests. By the fortieth one, are you still reading?',
			'In a separate experiment, each of 1,053 paid testers saw one dangerous prompt. About 14% caught it. Auto mode blocked 89% of the same commands.'
		],
		example: {
			title: 'Where did the job stop?',
			body: [
				'Answer in the waiting thread. Saying yes in the main Project conversation won’t help. Threads already use auto mode when available.',
				'In the terminal, approving a blocked action in <code>/permissions</code> lets Claude retry. It can get blocked again. A lasting exception takes a separate rule.'
			]
		},
		wrong: [
			'Auto mode missed about one dangerous command in nine in that test. None of those commands actually ran.',
			'Cloud Project threads ignore permission rules and automatic actions defined in the project’s <code>.claude/settings.json</code>. A chat warning can disappear when the conversation gets shortened. I’d withhold live passwords and block publishing through the hosting account.'
		],
		anywhere: {
			text: 'Where manual approvals are available, I’d use them for the first week. Try loosening them on an isolated copy. Keep control of anything that deletes data or sends money or email.'
		},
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
		problem: 'The agent says it’s done. You book table 6 in English, then switch to German and book it again for the same Friday at 7. Two confirmations.',
		boris: [
			'Boris says this advice still holds up a year later. Have Claude use the app from start to finish. He recommends saving the instructions as a skill called <code>verify</code> in <code>.claude/skills/</code>.'
		],
		figure: 'verify',
		example: {
			title: 'The second booking has to fail',
			body: [
				'I want to see the first reservation after a reload and the second one getting turned down.',
				'My <a href="https://github.com/Jeff-Kazzee/jeffkazzee.dev/tree/dev/.claude/skills/verify">verify skill for jeffkazzee.dev</a> opens the site in Chrome. Separate scripts check links and estimate page size. The checklist comes from the production branch, so changing the copy under test won’t change the answers it’s checked against.',
				'Here’s a smaller example. For table 6, I’d switch to German before step 4.'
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
			needs: 'Needs an agent with the files, a browser and Docker to start the test site.'
		},
		wrong: [
			'The example assumes those commands and pages exist. It checks consecutive bookings. Two people tapping Book simultaneously need a separate test.',
			'Watch for agents changing tests to pass or faking results. <a href="https://x.com/bcherny/status/2135829829660647748">Boris told a reader</a> he no longer assigns separate agents to build and check. The Claude Code team still uses a fresh reviewer. I’d keep one for risky changes.'
		],
		anywhere: {
			text: 'Compatible agents can read skills too. In Claude Code, <code>.claude/skills/verify/SKILL.md</code> at the project root can replace the built-in <code>/verify</code>. Or put the checks in <code>CHECK.md</code> and tell your agent when to use it.'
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
			'Boris asks Claude or Tag to schedule weekly chores. Claude removes unused code, tries odd inputs to find crashes and fixes tests that sometimes fail on unchanged code.',
			'Other jobs wrap up experiments, update the docs, speed up checks and trim downloads.'
		],
		example: {
			title: 'Which links broke this week?',
			prompt: [
				'Every Monday, check my site for broken links. Fix up to ten. If you can’t tell where a link should go, leave it alone and flag it for me.',
				'If you fixed nothing, open nothing. Otherwise, run the site’s `verify` check. If it fails or you can’t run it, stop and tell me why.',
				'Open one pull request showing each old address beside its replacement.'
			],
			body: [
				'My site’s checker can flag a missing external page as a warning and still pass. I’d read the warnings and click each replacement. A perfectly good link can take you to last winter’s menu.'
			],
			needs: 'Needs a scheduled agent that can access the site’s files and links, run the check and open a pull request.'
		},
		wrong: [
			'Boris says you can be casual about the prompt. I’d follow the docs. Overnight instructions need to stand on their own and say what counts as done.',
			'Eight jobs can mean eight pull requests every Monday. If nobody reads them, turn one off.'
		],
		status: 'Claude Code’s cloud routines are now called scheduled tasks. They’re in research preview. Recurring schedules run at most hourly. Other triggers have different limits. Pull requests and actions through linked accounts appear under your name.',
		anywhere: { text: 'Codex has scheduled tasks too. Command-line agents can run alongside your scheduled checks.' },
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
		problem: 'The host types “Lee” into the booking search on a phone. The screen still says “L.” You tell the agent to search less often.',
		boris: [
			'Boris says he no longer dictates every step. In his example, he asks Claude to use test results to find and fix the causes of intermittent failures every week.'
		],
		example: {
			title: 'Two ways to ask, with times in milliseconds (ms)',
			compare: [
				{
					label: 'Steps',
					text: 'Wait 300ms after I stop typing before searching. Tell me if it feels faster.',
					needs: 'Needs an agent with the site’s files.'
				},
				{
					label: 'Outcome',
					text: 'On a mid-range Android phone with 5,000 bookings loaded, make each letter appear within 50ms. Keep the way search talks to the server unchanged. Show me the timings before and after.',
					needs: 'Needs an agent with the files and a way to test on that phone.'
				}
			],
			body: [
				'The first prompt delays the search. You could still be waiting for the e’s. The second measures the delay you noticed.'
			]
		},
		wrong: [
			'Include details only you know. Name the file if it matters. Spell out any required order when moving records or publishing updates.'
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
		problem: 'Friday night, bookings are failing. The agent offers five guesses. It can see the code but can’t read the error log, the site’s record of what went wrong.',
		boris: [
			'When Claude guesses wrong, Boris asks what information it lacked. He keeps it connected to GitHub, Datadog, Slack, BigQuery and Google Docs, among others.'
		],
		example: {
			title: 'What changed at 2:14 p.m.?',
			body: [
				'Give the agent the log and the site’s update history. The first failures show up at 2:14 p.m., all on the German page. Around then, someone changed how the site looks up available tables.',
				'I’d investigate that change first. The timing alone doesn’t prove it caused the failures.'
			]
		},
		wrong: [
			'Instructions buried in a page or support ticket can trick an agent into following them. That’s prompt injection. Each connection gives those instructions another way in. Connect only tools you trust. Give the agent read-only access to just the records it needs. Disconnect unused tools to free up room in the conversation.'
		],
		anywhere: { text: 'Start with what you keep pasting. Claude and Codex can connect to tools through a shared standard called MCP.' },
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
		problem: 'The agent adds a pop-up asking guests to join the mailing list. The owner hates pop-ups. Nobody told the agent.',
		boris: [
			'Boris is trying three files in the project’s <code>docs/</code> folder. He finds it especially useful to spell out which security risks matter. Otherwise Claude can get overly cautious.'
		],
		example: {
			title: 'What the owner could have written',
			files: [
				{ name: 'PRODUCT.md', text: 'The host has a guest on the phone. A booking takes four clicks or fewer.' },
				{ name: 'DESIGN.md', text: 'No pop-ups. Keep the corners square and use one orange button per screen.' },
				{ name: 'SECURITY.md', text: 'We trust staff. Check anything guests enter. This plan doesn’t cover someone using an unlocked staff laptop.' }
			],
			needs: 'Draft these in a normal chat. Paste them into the files yourself or use an agent with file access.'
		},
		wrong: [
			'Assign someone to remove stale rules. Keep sensitive details private. The docs warn that Claude can ignore guidance. Use settings to block forbidden actions. I’d add automatic checks too.'
		],
		anywhere: {
			text: 'Point to these files in your agent’s instructions. Claude Code can read <code>AGENTS.md</code>. If you use <code>CLAUDE.md</code> or <code>CLAUDE.local.md</code>, import <code>AGENTS.md</code> there or include the instructions directly.'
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
			'Boris says Claude handles most reviews and approvals at Anthropic. It fixes failed checks and works through review comments. He says that eases the workload and improves quality. His reviews run automatically.'
		],
		why: [
			'Google’s 2025 DORA survey linked AI use to teams shipping more changes, with less stable releases. The Claude Code team says it merged more than twice as many pull requests in September as in June. The share it had to undo fell by over 40%. Those figures alone can’t tell us why.'
		],
		example: {
			title: 'How I’d sort the last twenty changes by risk',
			tiers: [
				{ risk: 'Low', what: 'Menu typo', who: 'Agent review and passing checks' },
				{ risk: 'Medium', what: 'Search improvements', who: 'Agent review and one person' },
				{ risk: 'High', what: 'Who can cancel a booking or issue a refund', who: 'Agent review and two people' }
			],
			body: [
				'These examples are mine. In October, the Claude Code team described a similar system with lighter requirements for trusted authors. An agent can’t fill a spot reserved for a person.',
				'If you work alone, looking again tomorrow helps. I’d still want a second person for a high-risk change.'
			]
		},
		wrong: [
			'A clean review can miss a bug. I’d ask a fresh agent to skip style comments and try cancelling another guest’s booking on the test site.',
			'I’d read its comments for a month before considering automatic approvals. In October the team said its rules didn’t automatically tighten when it had to undo more changes.'
		],
		status: 'Managed Code Review requires Team or Enterprise. It reports findings without approving or blocking changes. Claude Approvals uses a separate policy. In a Claude Code session, <code>/code-review</code> works on any plan.',
		anywhere: { text: 'Codex reviews pull requests too.' },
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
			'Boris says he’s found Claude especially good at this since Opus 4.8. He links it to number 4 because Claude has to measure each change. One example aims to get automatic checks under five minutes at least 90% of the time, with weekly tuning. Another asks for a page to load in under 500 milliseconds after a tap.'
		],
		figure: 'improve',
		example: {
			title: 'A 240 KB budget for the home page',
			body: [
				'On jeffkazzee.dev, I set a 240 KB budget for the home page on a phone. The check estimates the size from the built files. If the estimate goes over budget, the check fails.',
				'I’d try that limit here. After shrinking the photo, measure the page and try booking again.'
			]
		},
		wrong: [
			'An empty page could beat 500 milliseconds. Checks run faster if you skip half of them. Protect what has to keep working. Test on the kind of phone your guests use and stop when nobody can tell the difference.'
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
			'Boris asks Claude for an interactive page or a video when code is new to him. He asks about the decisions behind it and shares the explanation during reviews and design discussions.'
		],
		example: {
			title: 'Draw the path of one reservation',
			prompt: [
				'Make a page tracing one booking from the tap to the saved record. Show when the table becomes unavailable. Name the file at each step. Flag the three decisions that would be hardest to undo and show the alternatives.'
			],
			body: [
				'I’d check three claims against the files, starting with the one about table 6.'
			],
			needs: 'Needs an agent with the site’s files.'
		},
		wrong: [
			'A convincing drawing can be wrong, and the next change can make it stale. A Claude Code artifact starts out private. Check who can see it before sharing how your site works.'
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
			'Boris thinks people keep asking for what worked when they started. He suggests trying a bigger job, like having Claude monitor a whole queue of bugs and verify each fix. He recommends staying involved in major design decisions.'
		],
		example: {
			title: 'One request at three sizes',
			ladder: [
				{ text: 'Fix the double booking for table 6. Show me the second attempt fails.', needs: 'Needs an agent with the files and test site.' },
				{
					text: 'Fix every booking bug reported this month. Reproduce each one first and add a check that catches it.',
					needs: 'Needs an agent with the files, reports and test site.'
				},
				{
					text: 'Run the checks weekly. Fix returning bugs. Of the distinct tests run each week, keep the share that both pass and fail on unchanged code under 1%. Ask me about design decisions.',
					needs: 'Needs a scheduled agent with the files and test history.'
				}
			],
			body: [
				'I’d try the next size up. Keep a dated list of failures. Retry them in two months and with each new model.'
			]
		},
		wrong: [
			'Ask for small pull requests so you don’t get four thousand lines to review at once. Set a spending limit. If you haven’t decided who can cancel, a better model won’t settle it.'
		],
		docs: [
			{ label: 'Best practices, on asking for the fuller version', url: 'https://code.claude.com/docs/en/best-practices' }
		]
	}
];

export const system = {
	title: 'How the habits fit together',
	note: 'Boris connects 10 to 4 himself. Most of the other connections are mine.',
	order: {
		title: 'The order I’d try them in',
		steps: [
			{ ideas: [4], text: 'Make sure the check catches a double booking.' },
			{ ideas: [8, 7, 6], text: 'Write down the house rules. Give the agent the information it needs and say what success looks like.' },
			{ ideas: [2, 3], text: 'Move to a disposable copy before loosening approvals.' },
			{ ideas: [9, 1], text: 'Automate review before adding agents.' },
			{ ideas: [5, 10], text: 'Schedule one chore with a measurable target.' },
			{ ideas: [11, 12], text: 'Get an explanation when you need one. Try a bigger job once the checks hold.' }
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
				{ text: 'I’ve set up one command that catches a double booking.', idea: 4 },
				{ text: 'The check follows a guest through the site.', idea: 4 },
				{ text: 'The files explain who the site serves, how it looks and which risks matter.', idea: 8 },
				{ text: 'The agent can see what I’d usually paste in, with read-only access where possible.', idea: 7 }
			]
		},
		{
			title: 'Before walking away',
			items: [
				{ text: 'I can throw away the machine.', idea: 2 },
				{ text: 'Settings the agent can’t change block forbidden actions.', idea: 3 },
				{ text: 'I’ve said what success looks like and what must stay the same.', idea: 6 },
				{ text: 'I’ve set a spending limit.', idea: 12 }
			]
		},
		{
			title: 'Before publishing',
			items: [
				{ text: 'Someone or something else reviewed the change.', idea: 9 },
				{ text: 'I’ve seen the actual check results.', idea: 4 },
				{ text: 'I got two people to approve high-risk changes to login, payments, data or how updates go live.', idea: 9 },
				{ text: 'I can explain what changed.', idea: 11 }
			]
		},
		{
			title: 'Every month',
			items: [
				{ text: 'Someone read every scheduled pull request. If any went unread, turn off a job.', idea: 5 },
				{ text: 'I checked what we might have sacrificed to hit each target.', idea: 10 },
				{ text: 'I retried a job that failed before.', idea: 12 }
			]
		}
	]
};

export const limits = {
	title: 'What I couldn’t confirm',
	items: [
		'Boris reported the 95% figure, the weeks-long jobs and his assessment of review quality. I couldn’t verify those independently.',
		'Anthropic published the auto mode results and its own review figures.',
		'I checked the docs on December 23, 2026. Projects were in beta. Claude Code’s cloud scheduled tasks were in research preview. The docs had already renamed routines.'
	]
};

export const colophon = 'Written with help from GPT and Claude, and illustrated with Claude, which is worth knowing in an article about Claude. The facts were checked against the linked sources on December 23, 2026. This is an independent guide. Anthropic and Boris Cherny had no part in it.';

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
