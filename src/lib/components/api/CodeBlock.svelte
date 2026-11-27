<script lang="ts">
	import '#lib/styles/highlight.css';
	import CopyButton from '../CopyButton.svelte';
	import { highlightSnippet, type CodeSample } from '#lib/highlight.ts';

	let { samples, title = null }: { samples: CodeSample[]; title?: string | null } = $props();

	let selectedIndex = $state(0);
	let selectedSample = $derived(samples[Math.min(selectedIndex, samples.length - 1)]);
	let highlightedCode = $derived(highlightSnippet(selectedSample.code, selectedSample.language));
	let hasTabs = $derived(samples.length > 1);
</script>

<div class="overflow-hidden rounded-md border border-line bg-code">
	<div class="flex items-center justify-between gap-2 border-b border-line bg-surface px-2">
		{#if hasTabs}
			<div class="flex min-w-0 gap-1 overflow-x-auto py-1.5" role="tablist">
				{#each samples as sample, index (sample.label)}
					<button
						type="button"
						role="tab"
						aria-selected={index === selectedIndex}
						class={[
							'rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition',
							index === selectedIndex
								? 'bg-surface-raised text-ink'
								: 'text-ink-muted hover:text-ink'
						]}
						onclick={() => (selectedIndex = index)}>{sample.label}</button
					>
				{/each}
			</div>
		{:else}
			<span class="px-1 py-2 text-xs font-medium text-ink-muted">{title ?? selectedSample.label}</span>
		{/if}
		<CopyButton text={selectedSample.code} label="Copy {selectedSample.label}" compact />
	</div>
	<pre class="snippet overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-code-ink"><code
			>{@html highlightedCode}</code
		></pre>
</div>
