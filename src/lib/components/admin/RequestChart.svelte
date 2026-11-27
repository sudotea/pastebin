<script lang="ts">
	interface TimelinePoint {
		minute: number;
		requests: number;
		errors: number;
		averageMs: number;
	}

	let { timeline }: { timeline: TimelinePoint[] } = $props();

	const chartWidth = 600;
	const chartHeight = 120;

	let peakRequests = $derived(Math.max(1, ...timeline.map((point) => point.requests)));
	let barWidth = $derived(chartWidth / Math.max(1, timeline.length));
	let timeFormatter = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });

	function barHeight(count: number): number {
		return count === 0 ? 0 : Math.max(2, (count / peakRequests) * chartHeight);
	}
</script>

<figure class="space-y-2">
	<svg
		viewBox="0 0 {chartWidth} {chartHeight}"
		class="h-32 w-full"
		preserveAspectRatio="none"
		role="img"
		aria-label="Requests per minute over the last hour"
	>
		{#each timeline as point, index (point.minute)}
			<rect
				x={index * barWidth + 1}
				y={chartHeight - barHeight(point.requests)}
				width={barWidth - 2}
				height={barHeight(point.requests)}
				rx="1.5"
				class="fill-focus"
			>
				<title
					>{timeFormatter.format(point.minute)}: {point.requests} requests, {point.errors} errors, {point.averageMs.toFixed(
						1
					)} ms average</title
				>
			</rect>
			{#if point.errors > 0}
				<rect
					x={index * barWidth + 1}
					y={chartHeight - barHeight(point.errors)}
					width={barWidth - 2}
					height={barHeight(point.errors)}
					rx="1.5"
					class="fill-red-500"
				/>
			{/if}
		{/each}
	</svg>
	<figcaption class="flex flex-wrap justify-between gap-x-4 text-xs text-ink-muted">
		<span>60 minutes ago</span>
		<span>Peak {peakRequests} requests per minute</span>
		<span>Now</span>
	</figcaption>
</figure>
