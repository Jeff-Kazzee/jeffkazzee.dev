<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import shareImage from '../../../../src/assets/work/share.png';
	import type { LayoutProps } from './$types';
	import '../../../../src/styles/project-art.css';
	import './work.css';
	let { data, children }: LayoutProps = $props();
	const image = $derived(new URL(shareImage, data.site).href);
	const alt = 'A crow carries a red envelope across the moon.';
</script>

<svelte:head>
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content={alt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:image" content={image} />
	<meta name="twitter:image:alt" content={alt} />
</svelte:head>

{@render children()}

<footer class="work-end">
	<a href="/wiki/">The Wiki {@render arrow()}</a>
	<a rel="external" href="/work-with-me/">1:1 AI coaching {@render arrow()}</a>
</footer>
