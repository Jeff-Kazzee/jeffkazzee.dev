<script lang="ts">
	import type { PageProps } from './$types';
	import { arrow } from '#lib/icons.svelte';
	import share from '../../../src/assets/work/share.png';
	import './home.css';

	let { data }: PageProps = $props();
	const studio = 'https://highsignalsociety.com/';
	const image = $derived(new URL(share, data.site).href);
	const summary =
		'I build websites for small businesses and tools for working with AI. I’m looking for web development work.';
</script>

<svelte:head>
	<title>Jeff Kazzee · Web developer</title>
	<meta name="description" content={summary} />
	<link rel="canonical" href={data.site + '/'} />
	<link rel="alternate" type="text/markdown" href={data.site + '/index.md'} />
	<link
		rel="alternate"
		type="application/rss+xml"
		title="Jeff Kazzee"
		href={data.site + '/rss.xml'}
	/>
	<meta property="og:title" content="Jeff Kazzee · Web developer" />
	<meta property="og:type" content="website" />
	<meta property="og:description" content={summary} />
	<meta property="og:url" content={data.site + '/'} />
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content="A crow carries a red envelope across the moon." />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={image} />
	<meta name="theme-color" content="#08131d" />
	<link
		rel="preload"
		href="/home/italic.woff2"
		as="font"
		type="font/woff2"
		crossorigin="anonymous"
	/>
</svelte:head>

{#snippet number(value: string)}
	<span class="number" aria-hidden="true">{value}</span>
{/snippet}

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

	{#each data.products as product (product.slug)}
		{@const lala = product.slug === 'lala'}
		{@const shot = lala ? 'lala' : 'ps5'}
		<section class="product" aria-labelledby={product.slug}>
			<div class="panel-label">
				{@render number(lala ? '02' : '03')}
				{lala ? 'Desktop workspace' : 'Alternate input'}
			</div>
			<div class="pitch">
				<h2 id={product.slug}><a href={product.path}>{product.title}</a></h2>
				<p>
					{lala
						? 'I give each AI agent its own Git branch. Lala puts the tasks, conversations and changes side by side so I can decide what to keep.'
						: 'A controller can be hard to use. I built a browser remote that lets you play a real PS5 with one mouse on Windows. An AI agent can help search your library or type on screen.'}
				</p>
				<div class="links">
					{#if product.liveUrl}<a class="button" href={product.liveUrl}>
							Visit Lala {@render arrow(true)}
						</a>{/if}
					<a class:button={!lala} href={product.releaseUrl}>
						{lala ? 'Prerelease 0.1.1' : 'Windows beta 0.3.1'}
						{@render arrow(true)}
					</a>
					<a href={product.repoUrl} aria-label={product.title + ' on GitHub'}>
						GitHub {@render arrow(true)}
					</a>
				</div>
			</div>
			<a class="screen" href={'/home/' + shot + '-960.avif'}>
				<picture>
					<source media="(max-width: 699px)" srcset={'/home/' + shot + '-540.avif'} />
					<img
						src={'/home/' + shot + '-960.avif'}
						width="960"
						height={lala ? 582 : 720}
						loading="lazy"
						alt={lala
							? 'Enlarge Lala’s workspace showing a print shop task, agent conversation and goal.'
							: 'Enlarge the PS5 browser remote showing the console, activity log and mouse controls.'}
					/>
				</picture>
			</a>
		</section>
	{/each}
	<section class="wiki" aria-labelledby="studio">
		<div class="panel-label">{@render number('04')} Client work</div>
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

		<h2 id="studio"><a href={studio}>High Signal Society {@render arrow(true)}</a></h2>
		<p>
			I co-founded a web studio for service businesses. I build sites that help people find you, see
			what you do and get in touch.
		</p>
		<a class="read" href="/small-business/">
			Websites and AI for small businesses {@render arrow()}
		</a>
		<div class="next">
			<a href="/projects/">Client work and project archive {@render arrow()}</a>
		</div>
	</section>
	<section class="contact sky" aria-labelledby="touch">
		{@render number('05')}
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
			<p><a href="/wiki/writing/">Read my writing {@render arrow()}</a></p>
			<p>
				<a rel="external" href="/blog/youtube-strategy-field-guide/">
					YouTube: A free illustrated field guide {@render arrow()}
				</a>
			</p>
		</div>
	</section>
	<aside class="volunteer">
		I volunteer with Free For Charity, helping nonprofits build and improve their websites. If you
		want to put your AI and development skills to work on something useful, <a
			href="https://freeforcharity.org/volunteer/"
		>
			come join us.
		</a>
	</aside>
</main>
