<script lang="ts">
	import LanguageIcon from './LanguageIcon.svelte';
	import StatCard from './admin/StatCard.svelte';
	import { getLanguage } from '#lib/languages.ts';
	import { formatBytes } from '#lib/limits.ts';
	import type { AccountStats } from '#lib/types.ts';

	let { stats }: { stats: AccountStats } = $props();

	const maxListedLanguages = 6;
	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

	let topLanguages = $derived(stats.languages.slice(0, maxListedLanguages));
	let topLanguageCount = $derived(topLanguages[0]?.count ?? 1);

	function formatDate(isoDate: string | null): string {
		return isoDate ? dateFormatter.format(new Date(isoDate)) : 'Never';
	}
</script>

<section class="card space-y-5 p-5">
	<div class="flex flex-wrap items-baseline justify-between gap-2">
		<h2 class="font-semibold">Your stats</h2>
		<a href="/dashboard/bins" class="link text-sm">View all bins</a>
	</div>

	{#if stats.binCount === 0}
		<p class="text-sm text-ink-muted">
			You have not created any bins yet. <a href="/" class="link">Create your first one</a>.
		</p>
	{:else}
		<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
			<StatCard
				label="Bins"
				value={stats.binCount}
				detail="{stats.textCount} text · {stats.imageCount} images"
			/>
			<StatCard
				label="Storage used"
				value={formatBytes(stats.totalBytes)}
				detail="{formatBytes(stats.imageBytes)} in images"
			/>
			<StatCard label="Last 30 days" value={stats.recentCount} detail="new bins" />
			<StatCard
				label="Latest bin"
				value={formatDate(stats.lastCreatedAt)}
				detail="First on {formatDate(stats.firstCreatedAt)}"
			/>
		</div>

		<div class="space-y-3">
			<h3 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Most used languages</h3>
			<ul class="space-y-2.5">
				{#each topLanguages as entry (entry.language)}
					<li class="grid grid-cols-[8rem_1fr_2.5rem] items-center gap-3 text-sm sm:grid-cols-[10rem_1fr_3rem]">
						<span class="flex min-w-0 items-center gap-2">
							<LanguageIcon languageId={entry.language} />
							<span class="truncate">{getLanguage(entry.language).label}</span>
						</span>
						<span class="h-2 overflow-hidden rounded-sm bg-surface-raised" aria-hidden="true">
							<span
								class="block h-full bg-focus"
								style:width="{(entry.count / topLanguageCount) * 100}%"
							></span>
						</span>
						<span class="text-right text-ink-muted tabular-nums">{entry.count}</span>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>
