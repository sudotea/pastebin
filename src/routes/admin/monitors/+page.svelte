<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidate } from '$app/navigation';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import RequestChart from '#lib/components/admin/RequestChart.svelte';
	import ServiceStatus from '#lib/components/admin/ServiceStatus.svelte';
	import StatCard from '#lib/components/admin/StatCard.svelte';
	import TimingTable from '#lib/components/admin/TimingTable.svelte';
	import { formatBytes } from '#lib/limits.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const refreshIntervalMs = 10_000;
	let isAutoRefreshing = $state(true);

	let processStatus = $derived(data.process);
	let metrics = $derived(data.metrics);
	let errorRate = $derived(
		metrics.totals.requests > 0 ? (metrics.totals.serverErrors / metrics.totals.requests) * 100 : 0
	);

	function formatUptime(totalSeconds: number): string {
		const days = Math.floor(totalSeconds / 86_400);
		const hours = Math.floor((totalSeconds % 86_400) / 3600);
		const minutes = Math.floor((totalSeconds % 3600) / 60);
		return days > 0 ? `${days}d ${hours}h` : `${hours}h ${minutes}m`;
	}

	onMount(() => {
		const timer = setInterval(() => {
			if (isAutoRefreshing && document.visibilityState === 'visible') invalidate('admin:monitors');
		}, refreshIntervalMs);
		return () => clearInterval(timer);
	});
</script>

<PageMeta title="Monitors - Admin" noIndex />

<div class="flex flex-wrap items-center justify-between gap-4">
	<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Monitors</h1>
	<div class="flex items-center gap-3">
		<label class="flex items-center gap-2 text-sm">
			<input type="checkbox" class="rounded" bind:checked={isAutoRefreshing} />
			Auto refresh
		</label>
		<form method="POST" action="?/resetMetrics" use:enhance>
			<button type="submit" class="button-secondary">Reset stats</button>
		</form>
	</div>
</div>

<StatusMessage successMessage={form?.successMessage} />

<div class="grid gap-4 sm:grid-cols-2">
	{#each data.services as service (service.name)}
		<ServiceStatus {service} />
	{/each}
</div>

<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
	<StatCard label="Uptime" value={formatUptime(processStatus.uptimeSeconds)} detail="Node {processStatus.nodeVersion}" />
	<StatCard
		label="Memory"
		value={formatBytes(processStatus.memory.residentBytes)}
		detail="Heap {formatBytes(processStatus.memory.heapUsedBytes)} / {formatBytes(processStatus.memory.heapTotalBytes)}"
	/>
	<StatCard
		label="Event loop delay"
		value="{processStatus.eventLoopDelayMs.p99.toFixed(1)} ms"
		detail="p99 · median {processStatus.eventLoopDelayMs.median.toFixed(1)} ms"
	/>
	<StatCard
		label="Requests"
		value={metrics.totals.requests}
		detail="{errorRate.toFixed(2)}% server errors"
	/>
</div>

<section class="card space-y-3 p-5">
	<h2 class="font-semibold">Requests per minute</h2>
	<RequestChart timeline={metrics.requestTimeline} />
</section>

<section class="card space-y-3 p-5">
	<div>
		<h2 class="font-semibold">Server response times</h2>
		<p class="text-xs text-ink-muted">Time spent on the server for each route, from the last 200 requests per route.</p>
	</div>
	<TimingTable
		rows={metrics.routes}
		emptyText="No requests recorded yet."
		columns={[
			{ label: 'Requests', read: (row) => row.requests },
			{ label: '4xx', read: (row) => row.clientErrors },
			{ label: '5xx', read: (row) => row.serverErrors },
			{ label: 'Median', read: (row) => row.medianMs, isDuration: true },
			{ label: 'p95', read: (row) => row.p95Ms, isDuration: true },
			{ label: 'Max', read: (row) => row.maxMs, isDuration: true }
		]}
	/>
</section>

<section class="card space-y-3 p-5">
	<div>
		<h2 class="font-semibold">Page load performance</h2>
		<p class="text-xs text-ink-muted">Measured in visitors' browsers. Full loads include network time, navigations are in-app page changes.</p>
	</div>
	<TimingTable
		rows={metrics.pages}
		emptyText="No page loads recorded yet."
		columns={[
			{ label: 'Loads', read: (row) => row.fullLoads },
			{ label: 'First byte', read: (row) => row.medianFirstByteMs, isDuration: true },
			{ label: 'Load median', read: (row) => row.medianLoadMs, isDuration: true },
			{ label: 'Load p95', read: (row) => row.p95LoadMs, isDuration: true },
			{ label: 'Navigations', read: (row) => row.navigations },
			{ label: 'Nav median', read: (row) => row.medianNavigationMs, isDuration: true }
		]}
	/>
</section>

<p class="text-xs text-ink-muted">
	Stats are kept in memory since {new Date(metrics.startedAt).toLocaleString()} · checked {new Date(
		data.checkedAt
	).toLocaleTimeString()}
</p>
