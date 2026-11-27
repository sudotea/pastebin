import { fail } from '@sveltejs/kit';
import { getStorageReport } from '#lib/server/adminBins.ts';
import { deleteBinsByIds } from '#lib/server/binRemoval.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

const maxBulkDelete = 50;

export const load: PageServerLoad = async (event) => {
	requireAdmin(event);
	return { report: await getStorageReport() };
};

export const actions = {
	deleteSelected: async (event) => {
		requireAdmin(event);
		const binIds = (await event.request.formData())
			.getAll('id')
			.filter((value): value is string => typeof value === 'string')
			.slice(0, maxBulkDelete);
		if (binIds.length === 0) return fail(400, { errorMessage: 'Select at least one bin.' });
		const deletedCount = await deleteBinsByIds(binIds);
		return { successMessage: `Deleted ${deletedCount} ${deletedCount === 1 ? 'bin' : 'bins'}.` };
	}
} satisfies Actions;
