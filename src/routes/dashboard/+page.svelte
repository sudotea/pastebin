<script lang="ts">
	import AccountStatsPanel from '#lib/components/AccountStatsPanel.svelte';
	import BinList from '#lib/components/BinList.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PageMeta title="Dashboard" noIndex />

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Welcome back, {data.user?.name}</h1>
		<p class="text-ink-muted">Your bins, usage and API access in one place.</p>
	</div>
	<a href="/" class="button-primary">
		<Icon name="plus" size={16} />
		New bin
	</a>
</div>

<AccountStatsPanel stats={data.stats} />

<section class="space-y-3">
	<div class="flex items-baseline justify-between gap-2">
		<h2 class="font-semibold">Recent bins</h2>
		<a href="/dashboard/bins" class="link text-sm">See all</a>
	</div>
	<BinList bins={data.recentBins} isManageable={false} />
</section>

<section class="card flex flex-wrap items-center justify-between gap-4 p-5">
	<div>
		<h2 class="font-semibold">API access</h2>
		<p class="text-sm text-ink-muted">
			{data.apiKeyCount === 0
				? 'Create an API key to upload from scripts and have the bins show up here.'
				: `You have ${data.apiKeyCount} active ${data.apiKeyCount === 1 ? 'key' : 'keys'}.`}
		</p>
	</div>
	<a href="/dashboard/api-keys" class="button-secondary">
		<Icon name="key" size={16} />
		Manage keys
	</a>
</section>
