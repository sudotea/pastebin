import { requireAdmin } from '#lib/server/guards.ts';
import { getMetricsSnapshot, resetMetrics } from '#lib/server/metrics.ts';
import { checkServices, getProcessStatus } from '#lib/server/monitors.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requireAdmin(event);
	event.depends('admin:monitors');
	return {
		services: await checkServices(),
		process: getProcessStatus(),
		metrics: getMetricsSnapshot(),
		checkedAt: new Date().toISOString()
	};
};

export const actions = {
	resetMetrics: async (event) => {
		requireAdmin(event);
		resetMetrics();
		return { successMessage: 'Performance stats have been reset.' };
	}
} satisfies Actions;
