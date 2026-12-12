<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import studioArt from '../../../../src/assets/work/high-signal-society.svg?url';
	import shareImage from '../../../../src/assets/work/share.png';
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
	<meta property="og:image" content={new URL(shareImage, data.site).href} />
	<meta property="og:image:alt" content="A crow carries a red envelope across the moon." />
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
		<img class="delivery" src={studioArt} width="660" height="320" alt="" />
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
