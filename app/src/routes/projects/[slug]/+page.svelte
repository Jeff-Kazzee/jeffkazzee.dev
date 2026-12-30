<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
	const project = $derived(data.project);
	const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });
</script>

<svelte:head>
	<title>{project.title} · Work · Jeff Kazzee</title>
	<meta name="description" content={project.description} />
	<link rel="canonical" href={data.site + project.path} />
	<link rel="alternate" type="text/markdown" href={data.site + project.path.slice(0, -1) + '.md'} />
	<meta name="theme-color" content="#08131d" />
	<meta property="og:url" content={data.site + project.path} />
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
						{project.releaseUrl.endsWith('.zip')
							? 'Windows x64 ZIP'
							: project.slug === 'lala'
								? 'Prerelease 0.1.1'
								: 'Windows beta'}
						{@render arrow(true)}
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
		</div>
		<aside>
			<dl>
				<dt>Status</dt>
				<dd class="project-status">
					{project.archived && project.status !== 'reference' ? 'Archived · ' : ''}{project.status}
				</dd>
				<dt>Date</dt>
				<dd><time datetime={project.date}>{date.format(new Date(project.date))}</time></dd>
				{#if project.stack.length}
					<dt>Built with</dt>
					<dd>{project.stack.join(' · ')}</dd>
				{/if}
				{#if project.tags.length}
					<dt>Tags</dt>
					<dd>{project.tags.join(' · ')}</dd>
				{/if}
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
