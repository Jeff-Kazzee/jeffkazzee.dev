<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import { sections, guides, notes, writing } from '../../../../../src/data/wiki';
	import type { PageProps } from './$types';
	import './wiki.css';

	let { data }: PageProps = $props();
	const current = $derived(data.section.slug);
	const title = $derived((current ? data.section.label + ' · ' : '') + 'The Wiki · Jeff Kazzee');
	const intro =
		'I build tools for coding agents. Here’s how to use them, check their work and figure out what broke.';
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={intro} />
	<link rel="canonical" href={data.site + data.section.path} />
	<link
		rel="alternate"
		type="text/markdown"
		href={data.site + data.section.path.slice(0, -1) + '.md'}
	/>
	<link
		rel="alternate"
		type="application/rss+xml"
		title="Jeff Kazzee"
		href={data.site + '/rss.xml'}
	/>
	<meta name="theme-color" content="#08131d" />
	<meta property="og:title" content={title} />
	<meta property="og:image" content={data.site + '/home/inspect-650.avif'} />
</svelte:head>

{#snippet symbol(slug: string)}
	<svg
		class="tool"
		viewBox="0 0 48 48"
		aria-hidden="true"
		stroke="currentColor"
		fill="none"
		stroke-width="2.8"
		stroke-linejoin="round"
	>
		{#if slug === 'browser-verification'}
			<path d="M4 7h38v31H4zM4 16h38M9 11.5h3m3 0h3" />
			<path class="accent" stroke-width="4" d="m15 26 6 6 11-12" />
		{:else if slug === 'team-worktree'}
			<circle cx="11" cy="8" r="5" /><circle cx="11" cy="40" r="5" />
			<path d="M11 13v22M11 33C11 20 35 31 35 14" />
			<circle class="accent" cx="35" cy="9" r="5" stroke-width="3.5" />
		{:else if slug === 'advisor-models'}
			<path d="M4 6h29v21H17l-9 7v-7H4zM10 14h17M10 20h11" />
			<path class="accent" d="M38 16h6v20h-5v6l-8-6H21v-4" />
		{:else}
			<path d="M13 18h22v5a11 11 0 0 1-22 0zM18 18V6m12 12V6M24 34v3c0 6-8 6-14 6" />
			<path class="accent" stroke-width="3.5" d="M9 18h30" />
		{/if}
	</svg>
{/snippet}

<main id="main" class="wiki-index">
	<div class="masthead">
		<h1>The Wiki</h1>
		<p>{intro}</p>
		<svg class="flight" viewBox="0 0 440 168" fill="none" aria-hidden="true">
			<path
				d="M2 140C160 156 276 63 214 54C149 45 141 189 340 80L419 35"
				stroke="currentColor"
				stroke-width="2"
				stroke-dasharray="7 6"
			/>
			<path
				fill="currentColor"
				d="M91 64l5 19 13 4-13 4-5 20-4-20-14-4 14-4zM313 17l3 13 9 3-9 3-3 13-3-13-10-3 10-3zM151 12l2 9 8 2-8 2-2 9-2-9-8-2 8-2z"
			/>
			<path stroke="#da331c" stroke-width="5" d="m393 29 32 2-10 29M105 118l21 18m0-21-18 24" />
		</svg>
		<img
			class="librarian"
			width="330"
			height="330"
			alt=""
			src="/home/inspect-330.avif"
			srcset="/home/inspect-330.avif 330w, /home/inspect-650.avif 650w"
			sizes="(max-width:699px) 35vw, (max-width:1200px) 27vw, 330px"
		/>
	</div>

	<nav class="filters" aria-label="Filter The Wiki">
		{#each sections as section (section.path)}
			<a href={section.path} aria-current={section.slug === current ? 'page' : undefined}>
				{section.label}
			</a>
		{/each}
	</nav>

	<div class="shelves" class:filtered={current !== ''}>
		{#if !current || current === 'guides'}
			<section class="guide-list" aria-labelledby="guides">
				<div class="shelf-title">
					<h2 id="guides">Guides</h2>
					<a rel="external" href="/deepseek-harness/">DeepSeek Harness {@render arrow()}</a>
				</div>
				{#each guides as guide (guide.path)}
					<a class="entry" rel="external" href={guide.path}>
						{@render symbol(guide.slug)}
						<div>
							<h3>{guide.title}</h3>
							<p>{guide.summary}</p>
						</div>
						{@render arrow()}
					</a>
				{/each}
			</section>
		{/if}

		{#if !current || current === 'notes'}
			<section class="note-list" aria-labelledby="notes">
				<div class="shelf-title">
					<h2 id="notes">Field notes</h2>
					<svg viewBox="0 0 67 35" width="67" height="35" aria-hidden="true" fill="currentColor">
						<path
							d="M38 1l4 13 12 3-12 3-4 14-4-14-12-3 12-3zM10 7l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM60 2l2 5 5 2-5 1-2 6-1-6-6-1 6-2z"
						/>
					</svg>
				</div>
				{#each notes as note (note.path)}
					<a class="entry" href={note.path}>
						<div>
							<h3>{note.title}</h3>
							<p>{note.summary}</p>
						</div>
						{@render arrow()}
					</a>
				{/each}
			</section>
		{/if}

		{#if !current || current === 'writing'}
			<section class="essays" aria-labelledby="writing">
				<h2 id="writing">Writing</h2>
				<div>
					{#each writing as essay (essay.path)}
						<a rel="external" href={essay.path}>{essay.title} {@render arrow()}</a>
					{/each}
				</div>
				<a class="archive" rel="external" href="/blog/">All writing {@render arrow()}</a>
			</section>
		{/if}
	</div>
	<div class="end-links">
		<a rel="external" href="/work-with-me/">1:1 AI coaching {@render arrow()}</a>
		<a rel="external" href="/rss.xml">RSS {@render arrow()}</a>
	</div>
</main>
