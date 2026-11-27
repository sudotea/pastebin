<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	let { label, hint, value = $bindable(), ...inputAttributes }: HTMLInputAttributes & {
		label: string;
		hint?: string;
	} = $props();
</script>

<label class="block space-y-1.5">
	<span class="text-sm font-medium">{label}</span>
	<input class="field" bind:value {...inputAttributes} />
	{#if hint}
		<span class="block text-xs text-ink-muted">{hint}</span>
	{/if}
</label>
