import { toBinSummary } from './bins.ts';
import { getDatabase, type BinWithOwner } from './database/index.ts';
import { deleteObjectQuietly, listObjectKeys } from './objectStorage.ts';
import { getStorageUsage } from './storageQuota.ts';
import type { AdminBinSummary, StorageReport } from '#lib/types.ts';

export const adminPageSize = 50;

export function pageOffset(currentPage: number): number {
	return (currentPage - 1) * adminPageSize;
}

export async function listAllBins(search: string, currentPage: number) {
	const { bins } = await getDatabase();
	const result = await bins.search({ search, offset: pageOffset(currentPage), limit: adminPageSize });

	return { bins: result.bins.map(toAdminBinSummary), totalCount: result.totalCount };
}

function toAdminBinSummary(bin: BinWithOwner): AdminBinSummary {
	return { ...toBinSummary(bin), ownerEmail: bin.ownerEmail };
}

const storageReportSize = 15;

export async function getStorageReport(): Promise<StorageReport & { usedBytes: number; maxBytes: number }> {
	const { bins } = await getDatabase();
	const [largestBins, owners, usage] = await Promise.all([
		bins.listLargest(storageReportSize),
		bins.storageByOwner(storageReportSize),
		getStorageUsage()
	]);
	return { largestBins: largestBins.map(toAdminBinSummary), owners, ...usage };
}

export async function removeOrphanedImages(): Promise<number> {
	const { bins } = await getDatabase();
	const [storedKeys, referencedKeys] = await Promise.all([
		listObjectKeys('images/'),
		bins.listImageKeys()
	]);
	const referencedKeySet = new Set(referencedKeys);
	const orphanedKeys = storedKeys.filter((key) => !referencedKeySet.has(key));

	await Promise.all(orphanedKeys.map(deleteObjectQuietly));
	return orphanedKeys.length;
}
