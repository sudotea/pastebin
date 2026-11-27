<script lang="ts">
	import Icon from './Icon.svelte';

	let {
		successMessage = null,
		errorMessage = null
	}: { successMessage?: string | null; errorMessage?: string | null } = $props();
</script>

{#if errorMessage}
	<p
		role="alert"
		class="flex items-start gap-2 rounded-md border border-red-600/35 bg-red-500/10 px-3 py-2 text-sm text-red-800 dark:border-red-400/35 dark:text-red-300"
	>
		<span class="mt-0.5"><Icon name="alert" size={16} /></span>
		<span class="min-w-0">{errorMessage}</span>
	</p>
{:else if successMessage}
	<p
		role="status"
		class="flex items-start gap-2 rounded-md border border-emerald-600/35 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-400/35 dark:text-emerald-300"
	>
		<span class="mt-0.5"><Icon name="check" size={16} /></span>
		<span class="min-w-0">{successMessage}</span>
	</p>
{/if}
