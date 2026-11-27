<script lang="ts">
	import Icon from './Icon.svelte';

	let {
		text,
		label,
		compact = false
	}: { text: string; label: string; compact?: boolean } = $props();

	let wasCopied = $state(false);
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	async function copyText() {
		await navigator.clipboard.writeText(text);
		wasCopied = true;
		clearTimeout(resetTimer);
		resetTimer = setTimeout(() => (wasCopied = false), 2000);
	}
</script>

{#if compact}
	<button
		type="button"
		class="inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-ink-muted transition hover:bg-surface-raised hover:text-ink"
		aria-label={wasCopied ? 'Copied' : label}
		onclick={copyText}
	>
		<Icon name={wasCopied ? 'check' : 'copy'} size={14} />
		<span>{wasCopied ? 'Copied' : 'Copy'}</span>
	</button>
{:else}
	<button type="button" class="button-secondary" onclick={copyText}>
		<Icon name={wasCopied ? 'check' : 'copy'} size={16} />
		{wasCopied ? 'Copied' : label}
	</button>
{/if}
