<script lang="ts">
	let { label, value, detail = null }: { label: string; value: string | number; detail?: string | null } =
		$props();
</script>

<div class="card min-w-0 p-4">
	<p class="text-xs font-medium tracking-wide text-ink-muted uppercase">{label}</p>
	<p class="mt-1 truncate text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
	{#if detail}
		<p class="mt-0.5 text-xs text-ink-muted">{detail}</p>
	{/if}
</div>
