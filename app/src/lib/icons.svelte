<script module lang="ts">
	export { arrow };
</script>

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
