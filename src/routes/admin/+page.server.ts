import { getDashboardStats } from '#lib/server/adminStats.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { getMetricsSnapshot } from '#lib/server/metrics.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requireAdmin(event);
	const metrics = getMetricsSnapshot();
	return {
		stats: await getDashboardStats(),
		requestTotals: metrics.totals,
		requestTimeline: metrics.requestTimeline
	};
};
