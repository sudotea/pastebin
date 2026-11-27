import { fail } from '@sveltejs/kit';
import { adminPageSize, listAllBins } from '#lib/server/adminBins.ts';
import { deleteBinsByIds } from '#lib/server/binRemoval.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { readListQuery } from '#lib/server/listQuery.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	requireAdmin(event);
	const { search, currentPage } = readListQuery(event.url);
	const { bins, totalCount } = await listAllBins(search, currentPage);
	return { bins, totalCount, search, currentPage, pageSize: adminPageSize };
};

export const actions = {
	deleteSelected: async (event) => {
		requireAdmin(event);
		const binIds = (await event.request.formData())
			.getAll('id')
			.filter((value): value is string => typeof value === 'string')
			.slice(0, adminPageSize);
		if (binIds.length === 0) return fail(400, { errorMessage: 'Select at least one bin.' });

		const deletedCount = await deleteBinsByIds(binIds);
		return { successMessage: `Deleted ${deletedCount} ${deletedCount === 1 ? 'bin' : 'bins'}.` };
	}
} satisfies Actions;
