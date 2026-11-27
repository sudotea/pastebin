<script lang="ts">
	import CopyButton from '../CopyButton.svelte';
	import Icon from '../Icon.svelte';
	import type { BinDetails } from '#lib/types.ts';

	let { bin, origin, onClose }: { bin: BinDetails; origin: string; onClose: () => void } = $props();

	let shareUrl = $derived(`${origin}/${bin.id}`);
	let rawUrl = $derived(`${origin}/${bin.id}/raw`);
	const embedThemes = [
		{ id: 'auto', label: 'Auto' },
		{ id: 'light', label: 'Light' },
		{ id: 'dark', label: 'Dark' }
	] as const;

	let embedTheme = $state<(typeof embedThemes)[number]['id']>('auto');

	let embedUrl = $derived(
		`${origin}/${bin.id}/embed${embedTheme === 'auto' ? '' : `?theme=${embedTheme}`}`
	);
	let isTextBin = $derived(bin.language !== 'img');
	let safeName = $derived(bin.name.replace(/[<>"&]/g, ''));

	let snippets = $derived(
		bin.language === 'img'
			? [
					{ label: 'HTML', code: `<img src="${rawUrl}" alt="${safeName}">` },
					{ label: 'Markdown', code: `![${bin.name.replace(/[[\]]/g, '')}](${rawUrl})` },
					{ label: 'BBCode', code: `[img]${rawUrl}[/img]` }
				]
			: [
					{
						label: 'HTML',
						code: `<iframe src="${embedUrl}" title="${safeName}" width="100%" height="400" style="border:0" loading="lazy"></iframe>`
					},
					{ label: 'Markdown link', code: `[${bin.name.replace(/[[\]]/g, '')}](${shareUrl})` },
					{ label: 'BBCode link', code: `[url=${shareUrl}]${bin.name}[/url]` }
				]
	);
</script>

<div class="card space-y-4 p-5">
	<div class="flex items-start justify-between gap-3">
		<div class="space-y-1">
			<h2 class="font-semibold">Embed</h2>
			<p class="text-sm text-ink-muted">Copy one of these into another site, forum or document.</p>
		</div>
		<button type="button" class="button-ghost px-2" aria-label="Close embed codes" onclick={onClose}>
			<Icon name="close" size={16} />
		</button>
	</div>
	{#if isTextBin}
		<div class="flex flex-wrap items-center gap-3">
			<span class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Theme</span>
			<div class="flex rounded-md border border-line p-0.5" role="radiogroup" aria-label="Embed theme">
				{#each embedThemes as theme (theme.id)}
					<button
						type="button"
						role="radio"
						aria-checked={embedTheme === theme.id}
						class={[
							'rounded px-3 py-1 text-sm transition',
							embedTheme === theme.id ? 'bg-surface-raised font-medium text-ink' : 'text-ink-muted hover:text-ink'
						]}
						onclick={() => (embedTheme = theme.id)}>{theme.label}</button
					>
				{/each}
			</div>
			<span class="text-xs text-ink-subtle">Auto follows the visitor's system setting.</span>
		</div>
		<iframe
			src={embedUrl}
			title="Embed preview"
			class="h-56 w-full rounded-md"
			loading="lazy"
		></iframe>
	{/if}
	<ul class="space-y-3">
		{#each snippets as snippet (snippet.label)}
			<li class="overflow-hidden rounded-md border border-line">
				<div class="flex items-center justify-between border-b border-line bg-surface-raised px-3 py-1">
					<span class="text-xs font-semibold text-ink-muted">{snippet.label}</span>
					<CopyButton text={snippet.code} label="Copy {snippet.label}" compact />
				</div>
				<pre class="overflow-x-auto bg-code px-3 py-2 font-mono text-xs text-code-ink">{snippet.code}</pre>
			</li>
		{/each}
	</ul>
</div>
