<script lang="ts">
	import type { Snippet } from 'svelte';
	import StatusMessage from './StatusMessage.svelte';

	let {
		title,
		subtitle,
		errorMessage = null,
		successMessage = null,
		children,
		footer
	}: {
		title: string;
		subtitle?: string;
		errorMessage?: string | null;
		successMessage?: string | null;
		children: Snippet;
		footer?: Snippet;
	} = $props();
</script>

<div class="mx-auto w-full max-w-md space-y-6">
	<div class="flex flex-col items-center gap-3 text-center">
		<img src="/BinChan.png" alt="BinChan" class="w-24" width="96" height="96" />
		<h1 class="text-3xl font-bold tracking-tight">{title}</h1>
		{#if subtitle}
			<p class="text-sm text-ink-muted">{subtitle}</p>
		{/if}
	</div>

	<div class="card space-y-4 p-6">
		<StatusMessage {errorMessage} {successMessage} />
		{@render children()}
	</div>

	{#if footer}
		<p class="text-center text-sm text-ink-muted">{@render footer()}</p>
	{/if}
</div>
