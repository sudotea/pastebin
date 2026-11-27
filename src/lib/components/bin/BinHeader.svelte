<script lang="ts">
	import Icon, { type IconName } from '../Icon.svelte';
	import LanguageBadge from '../LanguageBadge.svelte';
	import type { BinDetails } from '#lib/types.ts';

	let { bin }: { bin: BinDetails } = $props();

	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

	const visibilityLabels: Record<BinDetails['visibility'], { label: string; icon: IconName } | null> = {
		link: null,
		password: { label: 'Password protected', icon: 'lock' },
		private: { label: 'Only you', icon: 'eye' }
	};

	let visibility = $derived(visibilityLabels[bin.visibility]);
</script>

<div class="min-w-0 space-y-2">
	<h1 class="truncate text-2xl font-bold tracking-tight sm:text-3xl">{bin.name}</h1>
	<div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-muted">
		<LanguageBadge languageId={bin.language} />
		<span>{dateFormatter.format(new Date(bin.createdAt))}</span>
		{#if bin.isOwner}
			<span class="inline-flex items-center gap-1" title="Views by other people">
				<Icon name="eye" size={14} />
				{bin.viewCount}
				{bin.viewCount === 1 ? 'view' : 'views'}
			</span>
		{/if}
		{#if visibility}
			<span class="inline-flex items-center gap-1">
				<Icon name={visibility.icon} size={14} />
				{visibility.label}
			</span>
		{/if}
		{#if bin.expiresAt}
			<span class="inline-flex items-center gap-1">
				<Icon name="clock" size={14} />
				Expires {dateFormatter.format(new Date(bin.expiresAt))}
			</span>
		{/if}
		{#if bin.burnAfterReading}
			<span class="inline-flex items-center gap-1">
				<Icon name="flame" size={14} />
				Burns after reading
			</span>
		{/if}
	</div>
</div>
