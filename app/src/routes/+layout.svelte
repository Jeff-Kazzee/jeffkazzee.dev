<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	import { page } from '$app/state';
	import { arrow } from '#lib/icons.svelte';
	import './site.css';

	let { data, children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<header>
	<a class="brand" href="/" aria-label="Jeff Kazzee home">
		<span class="wordmark">jeffkazzee.dev</span><span class="initials">JK</span>
	</a>
	<nav class="main-nav" aria-label="Main">
		<a href="/projects/" aria-current={page.url.pathname === '/projects/' ? 'page' : undefined}>
			Work
		</a>
		<a href="/wiki/" aria-current={page.url.pathname === '/wiki/' ? 'page' : undefined}>The Wiki</a>
		<a href="/prompts/" aria-current={page.url.pathname === '/prompts/' ? 'page' : undefined}>
			Prompts
		</a>
		<a class="studio" href="https://highsignalsociety.com/">Studio {@render arrow(true)}</a>
		<a class="email" href={data.email}>Email me {@render arrow(true)}</a>
	</nav>
</header>

{@render children()}
