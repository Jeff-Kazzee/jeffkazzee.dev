<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const project = $derived(data.project);
	const photos = import.meta.glob<string>(
		[
			'../../../../../src/content/projects/_images/*',
			'!../../../../../src/content/projects/_images/{vivary*,sdlc-skills.png}'
		],
		{
			eager: true,
			query: '?url',
			import: 'default'
		}
	);
</script>

<svelte:head>
	<title>{project.title} · Work · Jeff Kazzee</title>
	<meta name="description" content={project.description} />
	<link rel="canonical" href={data.site + project.path} />
	<link rel="alternate" type="text/markdown" href={data.site + project.path.slice(0, -1) + '.md'} />
	<meta name="theme-color" content="#08131d" />
	<meta property="og:title" content={project.title} />
	<meta property="og:description" content={project.description} />
</svelte:head>

<main id="main" class="work">
	<article class="project">
		<div class="cover">
			<a class="back" href="/projects/">← All work</a>
			<span class="project-print" data-project={project.slug} aria-hidden="true"></span>
			<h1>{project.title}</h1>
			<p>{project.description}</p>
			<div class="actions">
				{#if project.slug === 'context-engine'}<a
						class="button"
						rel="external"
						href="/context-engine/#demo"
					>
						Try the demo {@render arrow()}
					</a>{/if}
				{#if project.releaseUrl}<a class="button" href={project.releaseUrl}>
						Windows beta {@render arrow(true)}
					</a>{/if}
				{#if project.liveUrl}<a class="button" href={project.liveUrl}>
						Visit site {@render arrow(true)}
					</a>{/if}
				{#if project.repoUrl}<a href={project.repoUrl}>View source {@render arrow(true)}</a>{/if}
				{#if project.slug === 'sdlc-skills'}<a
						rel="external"
						href="/.well-known/agent-skills/index.json"
					>
						This site’s skills {@render arrow()}
					</a>{/if}
			</div>
		</div>
		<div class="story">
			<div class="copy">{@html project.html}</div>
			{#each project.screenshots ?? [] as shot}
				<figure>
					<img
						loading="lazy"
						src={photos['../../../../../src/content/projects/' + shot.src.slice(2)]}
						alt={shot.alt}
					/>
					<figcaption>{shot.alt}</figcaption>
				</figure>
			{/each}
		</div>
		<aside>
			<dl>
				<dt>Status</dt>
				<dd>
					{project.archived && project.status !== 'reference' ? 'Archived · ' : ''}{project.status}
				</dd>
				<dt>Built with</dt>
				<dd>{project.stack.join(' · ')}</dd>
			</dl>
			{#if data.next.path !== project.path}
				<a class="related" href={data.next.path}>
					<small>Next project</small>{data.next.title}
					{@render arrow()}
				</a>
			{/if}
			<a class="related" href="https://highsignalsociety.com/inquiry/">
				<small>High Signal Society</small>Start a project {@render arrow(true)}
			</a>
		</aside>
	</article>
</main>
