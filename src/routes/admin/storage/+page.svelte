<script lang="ts">
	import BinList from '#lib/components/BinList.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import UsageBar from '#lib/components/admin/UsageBar.svelte';
	import { formatBytes } from '#lib/limits.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let report = $derived(data.report);
	let largestOwnerBytes = $derived(report.owners[0]?.totalBytes || 1);
</script>

<PageMeta title="Storage - Admin" noIndex />

<div>
	<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Storage</h1>
	<p class="text-ink-muted">Find what is using the most space.</p>
</div>

<section class="card space-y-3 p-5">
	<h2 class="font-semibold">Image storage</h2>
	<UsageBar usedBytes={report.usedBytes} maxBytes={report.maxBytes} />
</section>

<section class="card space-y-4 p-5">
	<h2 class="font-semibold">Top uploaders</h2>
	{#if report.owners.length === 0}
		<p class="text-sm text-ink-muted">Nothing stored yet.</p>
	{:else}
		<ul class="space-y-2.5">
			{#each report.owners as owner (owner.ownerId ?? 'anonymous')}
				<li class="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-3 text-sm">
					<span class="truncate" title={owner.ownerEmail ?? 'Anonymous'}>
						{owner.ownerEmail ?? (owner.ownerId ? 'Deleted user' : 'Anonymous')}
					</span>
					<span class="h-2 overflow-hidden rounded-sm bg-surface-raised" aria-hidden="true">
						<span class="block h-full bg-focus" style:width="{(owner.totalBytes / largestOwnerBytes) * 100}%"></span>
					</span>
					<span class="text-right text-ink-muted tabular-nums">
						{formatBytes(owner.totalBytes)} · {owner.binCount} bins
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section class="space-y-3">
	<h2 class="font-semibold">Largest bins</h2>
	<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />
	<BinList bins={report.largestBins} isEditable={false} showOwner />
</section>
