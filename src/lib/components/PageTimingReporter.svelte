<script lang="ts">
	import { onMount } from 'svelte';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { latestPageTiming } from '#lib/pageTiming.svelte.ts';

	let navigationStartedAt: number | null = null;

	function report(kind: 'load' | 'navigation', durationMs: number, firstByteMs: number | null) {
		const routeKey = page.route.id;
		if (!Number.isFinite(durationMs) || durationMs <= 0) return;
		latestPageTiming.durationMs = durationMs;
		latestPageTiming.serverMs = firstByteMs;
		if (!routeKey) return;
		const timing = JSON.stringify({ routeKey, kind, durationMs, firstByteMs });
		navigator.sendBeacon('/api/page-timing', new Blob([timing], { type: 'application/json' }));
	}

	onMount(() => {
		const reportFullLoad = () => {
			const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
			if (entry) report('load', entry.loadEventEnd || entry.domContentLoadedEventEnd, entry.responseStart);
		};
		if (document.readyState === 'complete') setTimeout(reportFullLoad, 0);
		else addEventListener('load', () => setTimeout(reportFullLoad, 0), { once: true });
	});

	beforeNavigate(({ willUnload }) => {
		navigationStartedAt = willUnload ? null : performance.now();
	});

	afterNavigate(({ type }) => {
		if (type === 'enter' || navigationStartedAt === null) return;
		report('navigation', performance.now() - navigationStartedAt, null);
		navigationStartedAt = null;
	});
</script>
