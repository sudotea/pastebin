import { fail } from '@sveltejs/kit';
import { isBinSort } from '#lib/binOptions.ts';
import { isLanguageId } from '#lib/languages.ts';
import { deleteOwnBin } from '#lib/server/binRemoval.ts';
import { listBinsByOwner } from '#lib/server/bins.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

const maxBulkDelete = 200;

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const params = event.url.searchParams;
	const search = (params.get('q') ?? '').trim().slice(0, 100);
	const languageParam = params.get('language');
	const language = isLanguageId(languageParam) ? languageParam : null;
	const sortParam = params.get('sort');
	const sort = isBinSort(sortParam) ? sortParam : 'newest';

	return {
		bins: await listBinsByOwner(user.id, { search, language, sort }),
		filters: { search, language, sort }
	};
};

export const actions = {
	deleteSelected: async (event) => {
		const user = requireUser(event);
		const binIds = (await event.request.formData())
			.getAll('id')
			.filter((value): value is string => typeof value === 'string')
			.slice(0, maxBulkDelete);
		if (binIds.length === 0) return fail(400, { errorMessage: 'Select at least one bin.' });

		let deletedCount = 0;
		for (const binId of binIds) {
			if (await deleteOwnBin(binId, user.id)) deletedCount++;
		}
		return { successMessage: `Deleted ${deletedCount} ${deletedCount === 1 ? 'bin' : 'bins'}.` };
	}
} satisfies Actions;
