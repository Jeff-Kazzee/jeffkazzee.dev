<script lang="ts">
	import type { PageProps } from './$types';
	import './library.css';

	let { data }: PageProps = $props();
	const title = 'Prompt library · Jeff Kazzee';
	const description =
		'Search prompts for making decisions, improving your AI setup and finishing projects. Copy one or download the collection as Markdown.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={data.site + '/prompts/'} />
	<link rel="alternate" type="text/markdown" href={data.site + '/prompts.md'} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={data.site + '/home/keyboard-540.avif'} />
	<meta name="theme-color" content="#08131d" />
	<script defer src="/prompt-library.js"></script>
</svelte:head>

<main id="main">
	<div class="cover">
		<h1>Prompt library</h1>
		<p>
			Copy a prompt into your AI chat. Add a real example, like a draft you rejected or a week of
			calendar entries.
		</p>
		<div class="links">
			<a href="#prompt-03">Try #03 first</a><a href="#guide">Choose a sequence</a>
		</div>
		<img
			src="/home/keyboard-540.avif"
			srcset="/home/keyboard-280.avif 280w, /home/keyboard-540.avif 540w"
			sizes="(max-width:699px) 43vw, (max-width:1440px) 30vw, 414px"
			alt=""
			width="540"
			height="540"
		/>
	</div>

	<div class="tools" data-enhanced hidden>
		<label>
			<svg
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2.4"
				aria-hidden="true"
			>
				<circle cx="10" cy="10" r="7" /><path d="M15 15l7 7" />
			</svg>
			<input
				type="search"
				id="query"
				autocomplete="off"
				placeholder="Search prompts"
				aria-label="Search prompts"
			/>
		</label>
		<div class="groups" role="group" aria-label="Filter by topic">
			{#each ['', ...data.topics] as topic}
				<button type="button" data-filter={topic}>{topic || 'All'}</button>
			{/each}
		</div>
	</div>

	<section class="list" aria-label="Prompts">
		<div class="list-top">
			<h2 id="matches" aria-live="polite">{data.prompts.length} prompts</h2>
			<a href="/prompts.md" download="Pinnacle-Model-Prompts.md">Download all (.md)</a>
		</div>
		<div id="library">
			{#each data.prompts as prompt (prompt.number)}
				<article id={'prompt-' + prompt.number} data-group={prompt.group}>
					<details>
						<summary>
							<span class="number">{prompt.number}</span>
							<span class="caption">
								<span class="name">{prompt.title}</span><span class="outcome">
									{prompt.outcome}
								</span>
							</span>
						</summary>
						<div class="inside">
							<p class="manual" hidden>Text selected. Use your device’s copy command.</p>
							<div class="prompt-body" tabindex="-1">{prompt.body}</div>
							<p>
								<strong>{Number(prompt.number) < 18 ? 'What changed' : 'Why it’s here'}</strong>
								{prompt.note}
							</p>
							<a class="permalink" href={'#prompt-' + prompt.number}>
								Link to prompt {prompt.number}
							</a>
						</div>
					</details>
					<button
						class="copy"
						type="button"
						hidden
						data-enhanced
						aria-label={'Copy prompt ' + prompt.number}
					>
						<svg
							viewBox="0 0 24 24"
							stroke="currentColor"
							stroke-width="2"
							fill="none"
							aria-hidden="true"
						>
							<path d="M5 15H3V3h12v2" /><rect x="8" y="8" width="13" height="13" rx="1" />
						</svg>
						<span>Copy</span>
					</button>
				</article>
			{/each}
		</div>
		<div id="empty" hidden>
			<p>No prompts match that search and topic.</p>
			<button type="button">Clear filters</button>
		</div>
	</section>

	<section class="guide" id="guide" aria-labelledby="sequences">
		<h2 id="sequences">Choose a sequence</h2>
		<p>
			You can use any prompt on its own. If you want to go further, take the result of one into the
			next.
		</p>
		{#each data.sequences as sequence}
			<div>
				<strong>{sequence.goal}</strong><span>
					{#each sequence.links as link, i}
						{#if i > 0}
							→
						{/if}<a href={'#prompt-' + link.number}>{link.label}</a>
					{/each}
				</span>
			</div>
		{/each}
	</section>
	<footer class="tail">
		<p>
			Prompts 01–17 adapt <a
				href="https://danielmiessler.com/blog/prompts-to-run-when-a-new-pinnacle-model-drops"
			>
				Daniel Miessler’s collection
			</a>, including Peter Steinberger’s repository loop. Prompts 18–20 cover testing demand,
			practicing a skill and finishing a project.
		</p>
		<a href="#main">Back to top ↑</a>
	</footer>
	<div class="sr" id="announcement" role="status"></div>
</main>
