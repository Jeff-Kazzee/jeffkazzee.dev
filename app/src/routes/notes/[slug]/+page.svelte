<script lang="ts">
	import type { PageProps } from './$types';
	import { arrow } from '#lib/icons.svelte';

	let { data }: PageProps = $props();
	const note = $derived(data.note);
	const date = new Intl.DateTimeFormat('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
</script>

<svelte:head>
	<title>{note.title} · The Wiki · Jeff Kazzee</title>
	<meta name="description" content={note.summary} />
	<link rel="canonical" href={data.site + note.path} />
	<link rel="alternate" type="text/markdown" href={data.site + note.path.slice(0, -1) + '.md'} />
	<meta property="og:type" content="article" />
	<meta name="theme-color" content="#08131d" />
</svelte:head>

<main id="main">
	<article>
		<div class="line">
			<a href="/wiki/">← The Wiki</a>
			<time datetime={note.updated}>{date.format(new Date(note.updated))}</time>
		</div>
		<h1>{note.title}</h1>
		{#each note.paragraphs as paragraph}<p>{paragraph}</p>{/each}
		{#if note.prompt}
			<blockquote>{note.example}</blockquote>
		{:else}
			<pre><code>{note.example}</code></pre>
		{/if}
		{#each note.after as paragraph}<p>{paragraph}</p>{/each}
	</article>
	<aside aria-label="Related pages">
		<a rel="external" href={data.guide.path}>
			<small>Guide / {data.guide.name}</small>{data.guide.title}
			{@render arrow()}
		</a>
		<a href={data.next.path}><small>Next field note</small>{data.next.title} {@render arrow()}</a>
		{#each data.backlinks as source}
			<a href={source.path}><small>Links here</small>{source.title} {@render arrow()}</a>
		{/each}
		<a href="/wiki/notes/"><small>The Wiki</small>All field notes {@render arrow()}</a>
	</aside>
</main>

<style>
	main {
		display: grid;
		grid-template-columns: minmax(0, 2.4fr) minmax(17rem, 1fr);
		gap: var(--gutter);
		align-items: start;
	}
	article {
		color: var(--ink);
		background: var(--paper);
		padding: clamp(1.2rem, 5vw, 5rem);
		font-size: clamp(1.05rem, 1.5vw, 1.25rem);
		line-height: 1.62;
	}
	.line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		border-bottom: 2px solid;
		padding-bottom: 1em;
		gap: 0.7rem;
		font-size: 0.95rem;
	}
	.line a {
		color: var(--red);
		padding-block: 0.5em;
	}
	h1 {
		font-size: clamp(2.35rem, 4.8vw, 4.4rem);
		line-height: 1.01;
		margin-block: 0.6em;
	}
	p {
		margin-block: 1em;
		max-width: 65ch;
	}
	blockquote,
	pre {
		margin: 1.7em 0;
		padding: 1.2em;
		background: #102134;
		color: var(--chalk);
		font-size: 0.95em;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		border-inline-start: 5px solid var(--orange);
	}
	pre {
		font: 0.84em/1.65 monospace;
	}
	aside {
		background: #102134;
		border: var(--rule) solid;
		padding: 0 clamp(1.2rem, 2vw, 2.25rem);
	}
	aside a {
		display: block;
		padding: 1.25em 0;
		font-size: clamp(1.1rem, 1.7vw, 1.5rem);
		line-height: 1.25;
	}
	aside a + a {
		border-top: 1px solid #68788b;
	}
	aside :global(.arrow) {
		vertical-align: middle;
		margin-left: 0.25em;
	}
	small {
		display: block;
		color: #ff8365;
		text-transform: uppercase;
		font-weight: 900;
		font-size: 0.82rem;
		letter-spacing: 0.06em;
		margin-bottom: 0.7em;
	}
	@media (max-width: 850px) {
		main {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
