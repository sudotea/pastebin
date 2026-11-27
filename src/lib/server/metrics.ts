const sampleLimit = 200;
const timelineMinutes = 60;
const maxTrackedRoutes = 200;

interface DurationSamples {
	values: number[];
	nextIndex: number;
}

interface RouteStats {
	requests: number;
	serverErrors: number;
	clientErrors: number;
	totalMs: number;
	maxMs: number;
	samples: DurationSamples;
}

interface PageLoadStats {
	fullLoads: number;
	navigations: number;
	loadSamples: DurationSamples;
	firstByteSamples: DurationSamples;
	navigationSamples: DurationSamples;
}

interface MinuteBucket {
	minute: number;
	requests: number;
	errors: number;
	totalMs: number;
}

const startedAt = Date.now();
const routeStats = new Map<string, RouteStats>();
const pageLoadStats = new Map<string, PageLoadStats>();
const timeline: MinuteBucket[] = [];

function createSamples(): DurationSamples {
	return { values: [], nextIndex: 0 };
}

function addSample(samples: DurationSamples, value: number) {
	if (samples.values.length < sampleLimit) {
		samples.values.push(value);
	} else {
		samples.values[samples.nextIndex] = value;
		samples.nextIndex = (samples.nextIndex + 1) % sampleLimit;
	}
}

function percentile(samples: DurationSamples, fraction: number): number | null {
	if (samples.values.length === 0) return null;
	const sorted = [...samples.values].sort((first, second) => first - second);
	return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * fraction))];
}

function currentMinuteBucket(): MinuteBucket {
	const minute = Math.floor(Date.now() / 60_000);
	const latestBucket = timeline.at(-1);
	if (latestBucket?.minute === minute) return latestBucket;

	const bucket = { minute, requests: 0, errors: 0, totalMs: 0 };
	timeline.push(bucket);
	while (timeline.length > 0 && timeline[0].minute <= minute - timelineMinutes) timeline.shift();
	return bucket;
}

export function recordRequest(routeKey: string, durationMs: number, status: number) {
	let stats = routeStats.get(routeKey);
	if (!stats) {
		if (routeStats.size >= maxTrackedRoutes) return;
		stats = {
			requests: 0,
			serverErrors: 0,
			clientErrors: 0,
			totalMs: 0,
			maxMs: 0,
			samples: createSamples()
		};
		routeStats.set(routeKey, stats);
	}

	stats.requests++;
	stats.totalMs += durationMs;
	stats.maxMs = Math.max(stats.maxMs, durationMs);
	if (status >= 500) stats.serverErrors++;
	else if (status >= 400) stats.clientErrors++;
	addSample(stats.samples, durationMs);

	const bucket = currentMinuteBucket();
	bucket.requests++;
	bucket.totalMs += durationMs;
	if (status >= 500) bucket.errors++;
}

export interface PageTiming {
	routeKey: string;
	kind: 'load' | 'navigation';
	durationMs: number;
	firstByteMs: number | null;
}

export function recordPageTiming(timing: PageTiming) {
	let stats = pageLoadStats.get(timing.routeKey);
	if (!stats) {
		if (pageLoadStats.size >= maxTrackedRoutes) return;
		stats = {
			fullLoads: 0,
			navigations: 0,
			loadSamples: createSamples(),
			firstByteSamples: createSamples(),
			navigationSamples: createSamples()
		};
		pageLoadStats.set(timing.routeKey, stats);
	}

	if (timing.kind === 'load') {
		stats.fullLoads++;
		addSample(stats.loadSamples, timing.durationMs);
		if (timing.firstByteMs !== null) addSample(stats.firstByteSamples, timing.firstByteMs);
	} else {
		stats.navigations++;
		addSample(stats.navigationSamples, timing.durationMs);
	}
}

export function getMetricsSnapshot() {
	const routes = Array.from(routeStats, ([route, stats]) => ({
		route,
		requests: stats.requests,
		serverErrors: stats.serverErrors,
		clientErrors: stats.clientErrors,
		averageMs: stats.totalMs / stats.requests,
		medianMs: percentile(stats.samples, 0.5),
		p95Ms: percentile(stats.samples, 0.95),
		maxMs: stats.maxMs
	})).sort((first, second) => second.requests - first.requests);

	const pages = Array.from(pageLoadStats, ([route, stats]) => ({
		route,
		fullLoads: stats.fullLoads,
		navigations: stats.navigations,
		medianLoadMs: percentile(stats.loadSamples, 0.5),
		p95LoadMs: percentile(stats.loadSamples, 0.95),
		medianFirstByteMs: percentile(stats.firstByteSamples, 0.5),
		medianNavigationMs: percentile(stats.navigationSamples, 0.5)
	})).sort((first, second) => second.fullLoads + second.navigations - (first.fullLoads + first.navigations));

	const currentMinute = Math.floor(Date.now() / 60_000);
	const bucketsByMinute = new Map(timeline.map((bucket) => [bucket.minute, bucket]));
	const requestTimeline = Array.from({ length: timelineMinutes }, (_, index) => {
		const minute = currentMinute - timelineMinutes + 1 + index;
		const bucket = bucketsByMinute.get(minute);
		return {
			minute: minute * 60_000,
			requests: bucket?.requests ?? 0,
			errors: bucket?.errors ?? 0,
			averageMs: bucket && bucket.requests > 0 ? bucket.totalMs / bucket.requests : 0
		};
	});

	const totals = routes.reduce(
		(sum, route) => ({
			requests: sum.requests + route.requests,
			serverErrors: sum.serverErrors + route.serverErrors
		}),
		{ requests: 0, serverErrors: 0 }
	);

	return { startedAt: new Date(startedAt).toISOString(), totals, routes, pages, requestTimeline };
}

export function resetMetrics() {
	routeStats.clear();
	pageLoadStats.clear();
	timeline.length = 0;
}
