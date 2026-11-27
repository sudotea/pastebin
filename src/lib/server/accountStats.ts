import { getDatabase } from './database/index.ts';
import type { AccountStats } from '#lib/types.ts';

const recentPeriodMs = 30 * 24 * 60 * 60 * 1000;

export async function getAccountStats(userId: string): Promise<AccountStats> {
	const { bins } = await getDatabase();
	const stats = await bins.statsForOwner(userId, new Date(Date.now() - recentPeriodMs));

	return {
		binCount: stats.binCount,
		textCount: stats.binCount - stats.imageCount,
		imageCount: stats.imageCount,
		totalBytes: stats.totalBytes,
		imageBytes: stats.imageBytes,
		recentCount: stats.recentCount,
		firstCreatedAt: stats.firstCreatedAt?.toISOString() ?? null,
		lastCreatedAt: stats.lastCreatedAt?.toISOString() ?? null,
		languages: stats.languages
	};
}
