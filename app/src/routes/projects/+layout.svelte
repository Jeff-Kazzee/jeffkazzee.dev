<script lang="ts">
	import { arrow } from '#lib/icons.svelte';
	import type { LayoutProps } from './$types';
	import '../../../../src/styles/project-art.css';
	import './work.css';
	let { children }: LayoutProps = $props();
</script>

{@render children()}

<footer class="work-end">
	<a href="/wiki/">The Wiki {@render arrow()}</a>
	<a rel="external" href="/work-with-me/">1:1 AI coaching {@render arrow()}</a>
</footer>
