<script lang="ts">
	import CodeEditor from '../CodeEditor.svelte';
	import MarkdownPreview from './MarkdownPreview.svelte';
	import type { BinDetails } from '#lib/types.ts';

	let { bin, rawUrl }: { bin: BinDetails; rawUrl: string } = $props();

	const markdownTabs = [
		{ id: 'preview', label: 'Preview' },
		{ id: 'source', label: 'Source' }
	] as const;

	let markdownView = $state<'preview' | 'source'>('preview');
</script>

{#if bin.language === 'img'}
	<div class="card flex justify-center p-4">
		<img src={rawUrl} alt={bin.name} class="max-h-[75vh] rounded-md object-contain" />
	</div>
{:else}
	{#if bin.language === 'md'}
		<div class="flex gap-1" role="tablist" aria-label="Markdown view">
			{#each markdownTabs as tab (tab.id)}
				<button
					type="button"
					role="tab"
					aria-selected={markdownView === tab.id}
					class={['button-ghost', markdownView === tab.id && 'bg-surface-raised text-ink']}
					onclick={() => (markdownView = tab.id)}>{tab.label}</button
				>
			{/each}
		</div>
	{/if}
	{#if bin.language === 'md' && markdownView === 'preview'}
		<MarkdownPreview markdown={bin.content} />
	{:else}
		{#key bin.id}
			<CodeEditor value={bin.content} language={bin.language} readOnly linkableLines />
		{/key}
	{/if}
{/if}
