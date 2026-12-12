<script lang="ts">
	import type { PageProps } from './$types';
	import './home.css';

	let { data }: PageProps = $props();
	const studio = 'https://highsignalsociety.com/';
	const essay = 'https://jeffkazzee.substack.com/p/the-chat-is-scratch-paper-so-where';
	const summary =
		'I’m a self-taught developer. I build tools for working with AI and write about what I learn.';
</script>

<svelte:head>
	<title>Jeff Kazzee · Developer and writer</title>
	<meta name="description" content={summary} />
	<link rel="canonical" href={data.site + '/'} />
	<link rel="alternate" type="text/markdown" href={data.site + '/index.md'} />
	<link
		rel="alternate"
		type="application/rss+xml"
		title="Jeff Kazzee"
		href={data.site + '/rss.xml'}
	/>
	<meta property="og:title" content="Jeff Kazzee · Developer and writer" />
	<meta property="og:type" content="website" />
	<meta property="og:description" content={summary} />
	<meta property="og:url" content={data.site + '/'} />
	<meta property="og:image" content={data.site + '/home/night-1660.avif'} />
	<meta name="theme-color" content="#08131d" />
	<link
		rel="preload"
		href="/home/italic.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

{#snippet arrow(out = false)}
	<svg
		class="arrow"
		viewBox="0 0 20 20"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		aria-hidden="true"
	>
		<path d={out ? 'M3 17L17 3M3 3H17V17' : 'M0 10H19M10 1L19 10L10 19'} />
	</svg>
{/snippet}

{#snippet number(value: string)}
	<span class="number" aria-hidden="true">{value}</span>
{/snippet}

<a class="skip" href="#main">Skip to content</a>
<header>
	<a class="brand" href="/" aria-label="Jeff Kazzee home">
		<span class="wordmark">jeffkazzee.dev</span><span class="initials">JK</span>
	</a>
	<nav aria-label="Main">
		<a rel="external" href="/projects/">Work</a>
		<a rel="external" href="/blog/">The Wiki</a>
		<a class="studio" href={studio}>Studio {@render arrow(true)}</a>
		<a class="email" href={data.email}>Email me {@render arrow(true)}</a>
	</nav>
</header>

<main id="main">
	<section class="intro sky" aria-labelledby="name">
		{@render number('01')}
		<h1 id="name"><span>Jeff</span> Kazzee</h1>
		<p>{summary}</p>
		<picture>
			<source
				media="(max-width: 699px)"
				srcset="/home/night-small-420.avif 420w, /home/night-small-780.avif 780w"
				sizes="94vw"
			/>
			<img
				src="/home/night-900.avif"
				srcset="/home/night-900.avif 900w, /home/night-1660.avif 1660w"
				sizes="(min-width: 1440px) 829px, 58vw"
				width="900"
				height="502"
				fetchpriority="high"
				alt="A crow carries a red context.md page across the moon."
			/>
		</picture>
	</section>

	<section class="experiment" aria-labelledby="project">
		<div class="panel-label">{@render number('02')} Experiment</div>
		<div class="project-meta">
			<h2 id="project"><a rel="external" href="/projects/context-engine/">Context Engine</a></h2>
			<p class="status">Alpha 0.1.6&nbsp; / &nbsp;Linux only</p>
		</div>
		<div class="demo">
			<p>
				My plugin lets Claude Code or Codex edit its own working notes. Change a line in the demo
				and see what the model gets next.
			</p>
			<a class="button" rel="external" href="/context-engine/#demo">
				Try the demo {@render arrow()}
			</a>
		</div>
		<img
			class="keyboard"
			src="/home/keyboard-280.avif"
			srcset="/home/keyboard-280.avif 280w, /home/keyboard-540.avif 540w"
			sizes="(min-width: 1200px) 271px, (min-width: 700px) 23vw, 33vw"
			width="280"
			height="280"
			alt="A crow taps a red key."
		/>
	</section>

	<section class="wiki" aria-labelledby="story">
		<div class="panel-label">{@render number('03')} The Wiki &nbsp;/&nbsp; Essay</div>
		<img
			class="inspect"
			src="/home/inspect-330.avif"
			srcset="/home/inspect-330.avif 330w, /home/inspect-650.avif 650w"
			sizes="(min-width: 1200px) 324px, (min-width: 700px) 27vw, 40vw"
			width="330"
			height="330"
			alt="The crow inspects two folders through a magnifying glass."
			loading="lazy"
		/>
		<h2 id="story"><a href={essay}>The Chat Is Scratch Paper. So Where Does the Truth Live?</a></h2>
		<p>
			I had two copies of the same project. The older one had synced more recently. Which one would
			an agent trust?
		</p>
		<a class="read" href={essay}>Read the essay {@render arrow(true)}</a>
		<div class="next">
			<a rel="external" href="/projects/vivary/">Explore Vivary {@render arrow()}</a>
			<p>Agent workspace in development</p>
		</div>
	</section>

	<section class="contact sky" aria-labelledby="touch">
		{@render number('04')}
		<img
			class="dish"
			src="/home/listen-250.avif"
			srcset="/home/listen-250.avif 250w, /home/listen-480.avif 480w"
			sizes="(min-width: 1200px) 240px, (min-width: 700px) 20vw, 40vw"
			width="250"
			height="247"
			alt="A radio telescope picks up a signal."
			loading="lazy"
		/>
		<h2 id="touch">Get in touch</h2>
		<a class="address" href={data.email}>{data.email.slice(7)} {@render arrow(true)}</a>
		<div class="more">
			<a rel="external" href="/work-with-me/">1:1 AI coaching {@render arrow()}</a>
			<p>Client work <a href={studio}>High Signal Society {@render arrow(true)}</a></p>
		</div>
	</section>
</main>
