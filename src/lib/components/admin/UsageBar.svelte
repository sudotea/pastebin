<script lang="ts">
	import { formatBytes } from '#lib/limits.ts';

	let { usedBytes, maxBytes }: { usedBytes: number; maxBytes: number } = $props();

	let usedPercent = $derived(maxBytes > 0 ? Math.min(100, (usedBytes / maxBytes) * 100) : 100);
	let barColor = $derived(
		usedPercent >= 90 ? 'bg-red-500' : usedPercent >= 70 ? 'bg-amber-500' : 'bg-focus'
	);
</script>

<div class="space-y-1.5">
	<div class="flex justify-between text-sm">
		<span class="font-medium">{formatBytes(usedBytes)} of {formatBytes(maxBytes)}</span>
		<span class="text-ink-muted tabular-nums">{usedPercent.toFixed(1)}%</span>
	</div>
	<div
		class="h-2 overflow-hidden rounded-sm bg-surface-raised"
		role="progressbar"
		aria-label="Storage used"
		aria-valuemin={0}
		aria-valuemax={100}
		aria-valuenow={Math.round(usedPercent)}
	>
		<div class="h-full {barColor}" style:width="{usedPercent}%"></div>
	</div>
</div>
