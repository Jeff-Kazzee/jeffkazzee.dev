<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import studioArt from '../../../../src/assets/work/high-signal-society.svg?url';
	import { studio, workDescription } from '../../../../src/data/work';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Work · Jeff Kazzee</title>
	<meta name="description" content={workDescription} />
	<link rel="canonical" href={data.site + '/projects/'} />
	<link rel="alternate" type="text/markdown" href={data.site + '/projects.md'} />
	<meta name="theme-color" content="#08131d" />
	<meta property="og:url" content={data.site + '/projects/'} />
	<meta property="og:title" content="Work · Jeff Kazzee" />
	<meta property="og:description" content={workDescription} />
</svelte:head>

<main id="main" class="work work-index">
	<section class="transmission" aria-labelledby="work">
		<h1 id="work">{studio.name}</h1>
		<p>{studio.intro}</p>
		<p class="example">{studio.example}</p>
		<div class="actions">
			<a class="button" href={studio.inquiry}>{studio.action} {@render arrow(true)}</a>
			<a href="/small-business/">
				Websites and AI for small businesses {@render arrow()}
			</a>
		</div>
		<img class="delivery" src={studioArt} width="660" height="320" alt="" />
	</section>

	<section class="clients" aria-labelledby="clients">
		<h2 id="clients">Client work</h2>
		<p>
			<a href="https://hclwellness.org/#toolkit-sections">
				HCL safety toolkit {@render arrow(true)}
			</a>
			<a href="https://github.com/FreeForCharity/FFC-EX-hclwellness.org/pull/168">
				My code changes {@render arrow(true)}
			</a>
		</p>
		<p>
			Our studio also built a <a href="https://hb.snfforms.com/forms">
				searchable catalog for SNF Printing {@render arrow(true)}
			</a>. Staff can update the medical forms in a Google Sheet.
		</p>
	</section>
	<section aria-labelledby="personal">
		<h2 id="personal">Independent work</h2>
		<p class="independent">
			My software, <a href="/wiki/writing/">writing</a> and
			<a href="/wiki/notes/">research notes</a>.
		</p>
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
