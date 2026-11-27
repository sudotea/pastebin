import { getDatabase, type RemovableBin } from './database/index.ts';
import { deleteObjectQuietly } from './objectStorage.ts';
import { binIdPattern } from './randomId.ts';

const expiredBatchSize = 200;
const expiredCleanupIntervalMs = 5 * 60 * 1000;

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

export async function removeBinsByRecords(removableBins: RemovableBin[]): Promise<number> {
	if (removableBins.length === 0) return 0;
	const { bins } = await getDatabase();
	await bins.deleteByPublicIds(removableBins.map((bin) => bin.publicId));
	await Promise.all(
		removableBins.flatMap((bin) => (bin.imageKey ? [deleteObjectQuietly(bin.imageKey)] : []))
	);
	return removableBins.length;
}

async function removeMatchingBins(filter: { publicId?: string; ownerId?: string }): Promise<number> {
	if (!filter.publicId && !filter.ownerId) return 0;
	const { bins } = await getDatabase();
	return removeBinsByRecords(await bins.findRemovable(filter));
}

export async function deleteOwnBin(binId: string, ownerId: string): Promise<boolean> {
	if (!binIdPattern.test(binId)) return false;
	return (await removeMatchingBins({ publicId: binId, ownerId })) === 1;
}

export async function deleteAnyBin(binId: string): Promise<boolean> {
	if (!binIdPattern.test(binId)) return false;
	return (await removeMatchingBins({ publicId: binId })) === 1;
}

export async function deleteBinsByOwner(ownerId: string): Promise<number> {
	return removeMatchingBins({ ownerId });
}

export async function deleteBinsByIds(binIds: string[]): Promise<number> {
	let removedCount = 0;
	for (const binId of binIds.filter((binId) => binIdPattern.test(binId))) {
		if (await deleteAnyBin(binId)) removedCount++;
	}
	return removedCount;
}

export async function removeExpiredBins(): Promise<number> {
	const { bins } = await getDatabase();
	let removedCount = 0;
	let batch = await bins.findRemovableExpired(new Date(), expiredBatchSize);
	while (batch.length > 0) {
		removedCount += await removeBinsByRecords(batch);
		if (batch.length < expiredBatchSize) break;
		batch = await bins.findRemovableExpired(new Date(), expiredBatchSize);
	}
	return removedCount;
}

export function startExpiredBinCleanup() {
	if (cleanupTimer) return;
	const runCleanup = () => {
		removeExpiredBins().catch((cleanupError) => {
			console.error('Removing expired bins failed', cleanupError);
		});
	};
	cleanupTimer = setInterval(runCleanup, expiredCleanupIntervalMs);
	cleanupTimer.unref();
	runCleanup();
}
