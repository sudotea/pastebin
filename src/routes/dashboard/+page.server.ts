import { getAccountStats } from '#lib/server/accountStats.ts';
import { listApiKeys } from '#lib/server/apiKeys.ts';
import { listBinsByOwner } from '#lib/server/bins.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { PageServerLoad } from './$types';

const recentBinCount = 5;

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const [stats, bins, apiKeys] = await Promise.all([
		getAccountStats(user.id),
		listBinsByOwner(user.id, { search: '', language: null, sort: 'newest' }, recentBinCount),
		listApiKeys(user.id)
	]);
	return { stats, recentBins: bins, apiKeyCount: apiKeys.length };
};
