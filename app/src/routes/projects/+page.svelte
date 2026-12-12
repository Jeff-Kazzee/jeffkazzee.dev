<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const summary =
		'Web design with High Signal Society, plus my independent projects in AI, data and games.';
</script>

<svelte:head>
	<title>Work · Jeff Kazzee</title>
	<meta name="description" content={summary} />
	<link rel="canonical" href={data.site + '/projects/'} />
	<link rel="alternate" type="text/markdown" href={data.site + '/projects.md'} />
	<meta name="theme-color" content="#08131d" />
	<meta property="og:title" content="Work · Jeff Kazzee" />
	<meta property="og:description" content={summary} />
	<meta property="og:image" content={data.site + '/home/listen-480.avif'} />
</svelte:head>

<main id="main" class="work">
	<section class="transmission" aria-labelledby="work">
		<h1 id="work">Work</h1>
		<p>
			<span>I co-run <strong>High Signal Society</strong>.</span> We design websites for specialist firms.
		</p>
		<div class="actions">
			<a class="button" href="https://highsignalsociety.com/inquiry/">
				Start a project {@render arrow(true)}
			</a>
			<a href="https://highsignalsociety.com/">Visit the studio {@render arrow(true)}</a>
		</div>
		<div class="receiver" aria-hidden="true">
			<svg viewBox="0 0 390 175" fill="none">
				<path
					d="M8 146C55 140 79 157 119 123S184 26 196 47C221 96 117 100 189 72S274 60 372 13"
					stroke="currentColor"
					stroke-width="1.7"
					stroke-dasharray="6 6"
				/>
				<path
					d="M77 124l5 18 14 4-14 4-5 18-5-18-14-4 14-4zM19 56l3 11 9 3-9 3-3 11-3-11-9-3 9-3zM308 114l3 11 10 3-10 3-3 11-3-11-10-3 10-3z"
					fill="currentColor"
				/>
				<path d="M339 10l37 1-13 33M134 36l-17 16m0-16 17 16" stroke="#ff4d31" stroke-width="5" />
			</svg>
			<img src="/home/listen-480.avif" width="480" height="475" alt="" />
		</div>
	</section>

	<section aria-labelledby="personal">
		<h2 id="personal">Personal projects</h2>
		<div class="shelf">
			{#each data.selected as project (project.slug)}
				<a class="panel" href={project.path}>
					<span class="project-print" aria-hidden="true" data-project={project.slug}></span>
					<div class="caption">
						<div class="state">{project.status}</div>
						<h3>{project.title} {@render arrow()}</h3>
						<p>{project.description}</p>
					</div>
				</a>
			{/each}
		</div>
	</section>
	<section aria-labelledby="earlier">
		<h2 id="earlier">Earlier work</h2>
		<div class="earlier">
			{#each data.earlier as project (project.slug)}
				<a href={project.path}>
					<span class="project-print" aria-hidden="true" data-project={project.slug}></span>
					<div>
						<h3>{project.title}</h3>
						<p>{project.description}</p>
					</div>
					<span class="state">{project.status === 'reference' ? 'Write-up' : 'Archived'}</span>
					{@render arrow()}
				</a>
			{/each}
		</div>
	</section>
</main>
