import { error, type Cookies } from '@sveltejs/kit';
import { canManageBin, checkBinAccess, isBinOwner, type BinAccess } from './binAccess.ts';
import { removeBinsByRecords } from './binRemoval.ts';
import { findBinRecord, recordBinView, toBinSummary } from './bins.ts';
import type { BinRecord } from './database/index.ts';
import { loginLimiter } from './rateLimit.ts';
import type { BinDetails, SessionUser } from '#lib/types.ts';

interface ViewRequest {
	viewer: SessionUser | null;
	cookies?: Cookies;
	password?: string | null;
	clientAddress?: string;
}

export function toBinDetails(bin: BinRecord, viewer: SessionUser | null): BinDetails {
	return {
		...toBinSummary(bin),
		content: bin.content,
		isOwner: isBinOwner(bin, viewer),
		canManage: canManageBin(bin, viewer),
		isEmbeddable: bin.visibility === 'link' && !bin.burnAfterReading
	};
}

export async function findAccessibleBin(
	binId: string,
	request: ViewRequest
): Promise<{ bin: BinRecord; access: BinAccess }> {
	if (request.password && request.clientAddress) {
		if (!loginLimiter(`bin-password:${request.clientAddress}`)) error(429, 'Too many password attempts');
	}
	const bin = await findBinRecord(binId);
	if (!bin) error(404, 'Bin not found');
	const access = await checkBinAccess(bin, request);
	if (access === 'denied') error(404, 'Bin not found');
	return { bin, access };
}

export function isBurnPending(bin: BinRecord, viewer: SessionUser | null): boolean {
	return bin.burnAfterReading && !canManageBin(bin, viewer);
}

export async function completeView(bin: BinRecord, viewer: SessionUser | null): Promise<void> {
	if (isBurnPending(bin, viewer)) {
		await removeBinsByRecords([
			{ publicId: bin.publicId, imageKey: bin.image?.key ?? null, sizeBytes: bin.sizeBytes }
		]);
		return;
	}
	if (!isBinOwner(bin, viewer)) await recordBinView(bin.publicId);
}
