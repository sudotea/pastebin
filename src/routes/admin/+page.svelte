<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import LanguageBadge from '#lib/components/LanguageBadge.svelte';
	import RequestChart from '#lib/components/admin/RequestChart.svelte';
	import StatCard from '#lib/components/admin/StatCard.svelte';
	import UsageBar from '#lib/components/admin/UsageBar.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let stats = $derived(data.stats);
	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
</script>

<PageMeta title="Admin dashboard" noIndex />

<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Dashboard</h1>

<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
	<StatCard label="Users" value={stats.userCount} detail="{stats.adminCount} admins" />
	<StatCard label="Bins" value={stats.binCount} detail="{stats.imageCount} images" />
	<StatCard label="New bins today" value={stats.binsToday} />
	<StatCard label="Active sessions" value={stats.activeSessions} />
</div>

<section class="card space-y-3 p-5">
	<div class="flex items-center justify-between">
		<h2 class="font-semibold">Storage</h2>
		<a href="/admin/settings" class="link text-sm">Change limit</a>
	</div>
	<UsageBar usedBytes={stats.storage.usedBytes} maxBytes={stats.storage.maxBytes} />
</section>

<section class="card space-y-3 p-5">
	<div class="flex items-center justify-between">
		<h2 class="font-semibold">Traffic</h2>
		<a href="/admin/monitors" class="link text-sm">
			{data.requestTotals.requests} requests · {data.requestTotals.serverErrors} errors since start
		</a>
	</div>
	<RequestChart timeline={data.requestTimeline} />
</section>

<section class="card p-5">
	<h2 class="mb-3 font-semibold">Recent bins</h2>
	{#if stats.recentBins.length === 0}
		<p class="text-sm text-ink-muted">No bins yet.</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each stats.recentBins as bin (bin.id)}
				<li class="flex items-center gap-3 py-2 text-sm">
					<a href="/{bin.id}" class="min-w-0 flex-1 truncate font-medium hover:text-accent-text">{bin.name}</a>
					<LanguageBadge languageId={bin.language} />
					<span class="hidden text-ink-muted sm:inline">{dateFormatter.format(new Date(bin.createdAt))}</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>
