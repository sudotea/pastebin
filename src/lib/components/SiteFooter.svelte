<script lang="ts">
	import Icon, { type IconName } from './Icon.svelte';
	import { latestPageTiming } from '#lib/pageTiming.svelte.ts';
	import { siteName, sourceCodeUrl } from '#lib/site.ts';

	const footerLinks: { title: string; href: string; icon: IconName; isExternal?: boolean }[] = [
		{ title: 'New bin', href: '/', icon: 'plus' },
		{ title: 'Info', href: '/info', icon: 'info' },
		{ title: 'API', href: '/api', icon: 'terminal' },
		{ title: 'GitHub', href: sourceCodeUrl, icon: 'github', isExternal: true }
	];

	type PageSpeed = 'fast' | 'medium' | 'slow';

	const speedStyles: Record<PageSpeed, string> = {
		fast: 'border-emerald-600/30 bg-emerald-600/15 text-emerald-800 dark:text-emerald-300',
		medium: 'border-amber-600/30 bg-amber-500/15 text-amber-800 dark:text-amber-300',
		slow: 'border-red-600/30 bg-red-500/15 text-red-800 dark:text-red-300'
	};

	let speed = $derived.by((): PageSpeed => {
		const durationMs = latestPageTiming.durationMs ?? 0;
		if (durationMs < 800) return 'fast';
		if (durationMs < 2500) return 'medium';
		return 'slow';
	});

	function formatDuration(durationMs: number): string {
		return durationMs < 1000 ? `${Math.round(durationMs)} ms` : `${(durationMs / 1000).toFixed(2)} s`;
	}
</script>

<footer class="border-t border-line bg-surface">
	<div class="mx-auto max-w-6xl px-4">
		<div class="flex flex-col items-center gap-4 py-6 sm:flex-row sm:justify-between">
			<a href="/" class="flex items-center gap-2.5">
				<img src="/BinChan.png" alt="" class="size-8 object-contain" width="32" height="32" />
				<span>
					<span class="block text-sm font-bold tracking-tight">{siteName}</span>
					<span class="block text-xs text-ink-subtle">Paste, save, share</span>
				</span>
			</a>
			<nav class="flex flex-wrap justify-center gap-1" aria-label="Footer">
				{#each footerLinks as link (link.href)}
					<a
						href={link.href}
						class="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-ink-muted transition hover:bg-surface-raised hover:text-ink"
						target={link.isExternal ? '_blank' : undefined}
						rel={link.isExternal ? 'noopener noreferrer' : undefined}
					>
						<Icon name={link.icon} size={16} />
						{link.title}
					</a>
				{/each}
			</nav>
		</div>
		<div
			class="flex flex-col items-center justify-between gap-2 border-t border-line py-3 text-xs text-ink-subtle sm:flex-row"
		>
			<span>Open source and self hosted.</span>
			{#if latestPageTiming.durationMs !== null}
				<span
					class="inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 font-mono tabular-nums {speedStyles[speed]}"
					title={latestPageTiming.serverMs !== null
						? `Server responded in ${formatDuration(latestPageTiming.serverMs)}`
						: 'Time to load this page'}
				>
					<Icon name="clock" size={12} />
					Loaded in {formatDuration(latestPageTiming.durationMs)}
				</span>
			{/if}
		</div>
	</div>
</footer>
