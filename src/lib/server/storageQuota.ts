import { getDatabase } from './database/index.ts';
import { getSettings } from './settings.ts';

export async function getStorageUsage(): Promise<{ usedBytes: number; maxBytes: number }> {
	const { bins } = await getDatabase();
	const [usedBytes, settings] = await Promise.all([bins.totalImageBytes(), getSettings()]);
	return { usedBytes, maxBytes: settings.maxStorageBytes };
}

export async function hasRoomForImage(newImageBytes: number, replacedImageBytes = 0): Promise<boolean> {
	const addedBytes = newImageBytes - replacedImageBytes;
	if (addedBytes <= 0) return true;
	const { usedBytes, maxBytes } = await getStorageUsage();
	return usedBytes + addedBytes <= maxBytes;
}
