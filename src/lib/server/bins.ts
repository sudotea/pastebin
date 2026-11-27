import {
	getDatabase,
	type BinChanges,
	type BinRecord,
	type BinSummaryRecord,
	type OwnerBinQuery,
	type StoredImage
} from './database/index.ts';
import { limitAnonymousExpiry } from '#lib/binOptions.ts';
import { removeBinsByRecords } from './binRemoval.ts';
import { resolveExpiry, resolvePasswordHash, type BinSettingsInput } from './binSettings.ts';
import { deleteObjectQuietly, putObject } from './objectStorage.ts';
import { binIdPattern, createBinId, createSecretToken } from './randomId.ts';
import { hasRoomForImage } from './storageQuota.ts';
import type { BinInput, ImageUpload, ValidationResult } from './validation.ts';
import type { BinSummary } from '#lib/types.ts';

const maxIdAttempts = 5;
const maxListedBins = 500;
const storageFullMessage = 'The site has run out of storage space. Please contact an administrator.';

export function toBinSummary(bin: BinSummaryRecord): BinSummary {
	return {
		id: bin.publicId,
		name: bin.name,
		language: bin.language,
		sizeBytes: bin.sizeBytes,
		visibility: bin.visibility,
		expiresAt: bin.expiresAt?.toISOString() ?? null,
		burnAfterReading: bin.burnAfterReading,
		viewCount: bin.viewCount,
		lastViewedAt: bin.lastViewedAt?.toISOString() ?? null,
		createdAt: bin.createdAt.toISOString(),
		updatedAt: bin.updatedAt.toISOString()
	};
}

export function isValidBinId(binId: string): boolean {
	return binIdPattern.test(binId);
}

export function isExpired(bin: Pick<BinRecord, 'expiresAt'>, now = Date.now()): boolean {
	return bin.expiresAt !== null && bin.expiresAt.getTime() <= now;
}

async function storeImage(image: ImageUpload): Promise<StoredImage> {
	const key = `images/${createSecretToken()}`;
	await putObject(key, image.bytes, image.mimeType);
	return { key, mimeType: image.mimeType, sizeBytes: image.bytes.byteLength };
}

async function insertWithUniqueId(bin: Omit<BinRecord, 'publicId'>): Promise<string> {
	const { bins } = await getDatabase();
	for (let attempt = 0; attempt < maxIdAttempts; attempt++) {
		const publicId = createBinId();
		if ((await bins.insert({ ...bin, publicId })) === 'inserted') return publicId;
	}
	throw new Error('Could not generate a unique bin id');
}

export async function createBin(
	input: BinInput,
	ownerId: string | null,
	settings: BinSettingsInput
): Promise<ValidationResult<string>> {
	const imageBytes = input.image?.bytes.byteLength ?? 0;
	if (!(await hasRoomForImage(imageBytes))) return { ok: false, message: storageFullMessage };

	let image: StoredImage | null = null;
	try {
		if (input.image) image = await storeImage(input.image);
		const now = new Date();
		const publicId = await insertWithUniqueId({
			name: input.name,
			language: input.language,
			content: input.content,
			image,
			sizeBytes: Buffer.byteLength(input.content) + imageBytes,
			ownerId,
			visibility: settings.visibility,
			passwordHash: await resolvePasswordHash(settings, null),
			expiresAt: ownerId ? (resolveExpiry(settings) ?? null) : limitAnonymousExpiry(resolveExpiry(settings) ?? null),
			burnAfterReading: settings.burnAfterReading,
			viewCount: 0,
			lastViewedAt: null,
			createdAt: now,
			updatedAt: now
		});
		return { ok: true, value: publicId };
	} catch (error) {
		if (image) await deleteObjectQuietly(image.key);
		throw error;
	}
}

export async function findBinRecord(binId: string): Promise<BinRecord | null> {
	if (!isValidBinId(binId)) return null;
	const { bins } = await getDatabase();
	const bin = await bins.findByPublicId(binId);
	if (!bin) return null;
	if (isExpired(bin)) {
		await removeBinsByRecords([
			{ publicId: bin.publicId, imageKey: bin.image?.key ?? null, sizeBytes: bin.sizeBytes }
		]);
		return null;
	}
	return bin;
}

export async function recordBinView(binId: string): Promise<void> {
	const { bins } = await getDatabase();
	await bins.recordView(binId, new Date());
}

export async function listBinsByOwner(
	ownerId: string,
	query: Omit<OwnerBinQuery, 'limit'>,
	limit = maxListedBins
): Promise<BinSummary[]> {
	const { bins } = await getDatabase();
	const ownedBins = await bins.listByOwner(ownerId, { ...query, limit: Math.min(limit, maxListedBins) });
	return ownedBins.map(toBinSummary);
}

function isSameKindOfBin(existingBin: BinRecord, input: BinInput): boolean {
	return (existingBin.language === 'img') === (input.language === 'img');
}

export async function updateBin(
	binId: string,
	ownerId: string,
	input: BinInput,
	settings: BinSettingsInput
): Promise<ValidationResult<null>> {
	const existingBin = await findBinRecord(binId);
	if (!existingBin || existingBin.ownerId !== ownerId || !isSameKindOfBin(existingBin, input)) {
		return { ok: false, message: 'Bin not found.' };
	}

	const oldImageBytes = existingBin.image?.sizeBytes ?? 0;
	const newImageBytes = input.image?.bytes.byteLength ?? oldImageBytes;
	if (input.image && !(await hasRoomForImage(newImageBytes, oldImageBytes))) {
		return { ok: false, message: storageFullMessage };
	}

	const { bins } = await getDatabase();
	let newImage: StoredImage | null = null;
	try {
		if (input.image) newImage = await storeImage(input.image);
		const changes: BinChanges = {
			name: input.name,
			language: input.language,
			content: input.content,
			sizeBytes: Buffer.byteLength(input.content) + newImageBytes,
			visibility: settings.visibility,
			passwordHash: await resolvePasswordHash(settings, existingBin.passwordHash),
			updatedAt: new Date()
		};
		if (newImage) changes.image = newImage;
		const newExpiry = resolveExpiry(settings);
		if (newExpiry !== undefined) changes.expiresAt = newExpiry;
		await bins.update(binId, ownerId, changes);
	} catch (error) {
		if (newImage) await deleteObjectQuietly(newImage.key);
		throw error;
	}

	if (newImage && existingBin.image) await deleteObjectQuietly(existingBin.image.key);
	return { ok: true, value: null };
}
