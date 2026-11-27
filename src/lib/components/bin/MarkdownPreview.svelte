<script lang="ts">
	import { onMount } from 'svelte';
	import '#lib/styles/markdown.css';

	let { markdown }: { markdown: string } = $props();

	let renderedHtml = $state<string | null>(null);

	onMount(async () => {
		const [{ marked }, { default: DOMPurify }] = await Promise.all([
			import('marked'),
			import('dompurify')
		]);
		const html = await marked.parse(markdown, { gfm: true, breaks: false });
		renderedHtml = DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'input'] });
	});
</script>

<div class="card markdown-body p-5 sm:p-8">
	{#if renderedHtml === null}
		<p class="text-sm text-ink-muted">Rendering preview...</p>
	{:else}
		{@html renderedHtml}
	{/if}
</div>
