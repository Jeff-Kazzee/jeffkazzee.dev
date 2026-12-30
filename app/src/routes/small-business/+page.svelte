<script lang="ts">
	import type { PageProps } from './$types';
	import { arrow } from '#lib/icons.svelte';
	import share from '../../../../src/assets/work/share.png';
	import { business, studio } from '../../../../src/data/work';
	let { data }: PageProps = $props();
	const url = $derived(data.site + '/small-business/');
	const image = $derived(new URL(share, data.site).href);
</script>

<svelte:head>
	<title>{business.title} · Jeff Kazzee</title>
	<meta name="description" content={business.intro} />
	<link rel="canonical" href={url} />
	<link rel="alternate" type="text/markdown" href={data.site + '/small-business.md'} />
	<meta property="og:title" content={business.title} />
	<meta property="og:description" content={business.intro} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content="A crow carries a red envelope across the moon." />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={image} />
</svelte:head>
<main id="main">
	<section class="lead">
		<div>
			<h1>{business.title}</h1>
			<p>{business.intro}</p>
		</div>
		<img src="/home/keyboard-540.avif" width="540" height="540" alt="A crow taps a red key." />
	</section>
	{#each business.examples as [question, answer], i (question)}
		<section class="example">
			<span aria-hidden="true">0{i + 1}</span>
			<h2>{question}</h2>
			<p>{answer}</p>
		</section>
	{/each}
	<section class="contact">
		<h2>What keeps coming up?</h2>
		<p>{business.contact}</p>
		<a class="button" href={studio.inquiry}>Contact High Signal Society {@render arrow(true)}</a>
		<p>
			Want to learn the tools yourself? <a rel="external" href="/work-with-me/">
				Try one-to-one AI coaching.
			</a>
		</p>
	</section>
</main>

<style>
	main {
		display: grid;
		gap: var(--gutter);
		overflow-wrap: anywhere;
	}
	section {
		padding: clamp(1.35rem, 4vw, 3.5rem);
		font-size: clamp(1rem, 1.5vw, 1.27rem);
		line-height: 1.5;
	}
	.lead,
	.example {
		display: grid;
		align-items: center;
		gap: 4%;
		background: var(--paper);
		color: var(--ink);
	}
	.lead {
		grid-template-columns: 1fr 29%;
		padding-block: 1.5rem;
	}
	img {
		width: 100%;
		mix-blend-mode: multiply;
	}
	h1 {
		font-size: clamp(2.1rem, 5.4vw, 5rem);
		font-style: italic;
		line-height: 1;
		text-wrap: balance;
	}
	h2 {
		font-size: clamp(1.5rem, 2.65vw, 2.5rem);
		text-wrap: balance;
	}
	.example {
		position: relative;
		grid-template-columns: 40% 1fr;
	}
	span {
		position: absolute;
		top: 0;
		left: 0;
		padding: 0.18rem 0.65rem;
		background: var(--ink);
		color: var(--chalk);
		font-weight: 900;
		font-style: italic;
		font-size: 1rem;
	}
	.contact {
		background: #102134;
		border: var(--rule) solid;
	}
	p {
		max-width: 54ch;
	}
	.lead p,
	.contact p,
	.button {
		margin-top: 1rem;
	}
	.button {
		display: inline-flex;
		background: var(--orange);
		color: var(--ink);
		font-size: 1rem;
	}
	.button:focus-visible {
		outline-color: var(--chalk);
	}
	.button:hover {
		background: var(--chalk);
	}
	p a {
		text-decoration: underline;
	}
	@media (max-width: 800px) {
		.lead,
		.example {
			display: block;
		}
		.example {
			padding-top: 2.7rem;
		}
		.example p {
			margin-top: 0.6rem;
		}
		img {
			width: 50%;
			max-width: 12rem;
			margin: 0 auto;
		}
		.lead {
			padding-bottom: 0;
		}
		.button {
			padding: 0.6em 0.75em;
		}
	}
</style>
