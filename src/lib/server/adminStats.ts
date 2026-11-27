import { getDatabase } from './database/index.ts';
import { countActiveSessions } from './sessions.ts';
import { getStorageUsage } from './storageQuota.ts';

export async function getDashboardStats() {
	const { bins, users } = await getDatabase();
	const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

	const [userCount, adminCount, binCount, imageCount, binsToday, activeSessions, storage, recentBins] =
		await Promise.all([
			users.count(),
			users.count({ role: 'admin' }),
			bins.count(),
			bins.count({ language: 'img' }),
			bins.count({ createdSince: dayAgo }),
			countActiveSessions(),
			getStorageUsage(),
			bins.listRecent(8)
		]);

	return {
		userCount,
		adminCount,
		binCount,
		imageCount,
		binsToday,
		activeSessions,
		storage,
		recentBins: recentBins.map((bin) => ({
			id: bin.publicId,
			name: bin.name,
			language: bin.language,
			createdAt: bin.createdAt.toISOString()
		}))
	};
}
