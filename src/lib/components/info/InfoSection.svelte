<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		id,
		title,
		subtitle = null,
		children
	}: { id: string; title: string; subtitle?: string | null; children: Snippet } = $props();
</script>

<section {id} class="scroll-mt-20 space-y-5" aria-labelledby="{id}-title">
	<div class="space-y-1">
		<h2 id="{id}-title" class="text-2xl font-bold tracking-tight">{title}</h2>
		{#if subtitle}
			<p class="text-ink-muted">{subtitle}</p>
		{/if}
	</div>
	{@render children()}
</section>
