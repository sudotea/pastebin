import {
	getDatabase,
	type BinChanges,
	type BinRecord,
	type BinSummaryRecord,
	type OwnerBinQuery,
	type StoredImage
} from './database/index.ts';
import { limitAnonymousExpiry } from '#lib/binOptions.ts';
import { isEncryptedBin } from './binAccess.ts';
import { createBinKey, encryptText, type BinKey } from './binEncryption.ts';
import { readImageUpload, storeImage } from './binImages.ts';
import { removeBinsByRecords } from './binRemoval.ts';
import { resolveExpiry, resolvePasswordHash, type BinSettingsInput } from './binSettings.ts';
import { deleteObjectQuietly } from './objectStorage.ts';
import { binIdPattern, createBinId } from './randomId.ts';
import { hasRoomForImage } from './storageQuota.ts';
import type { BinInput, ImageUpload, ValidationResult } from './validation.ts';
import type { BinSummary } from '#lib/types.ts';

const maxIdAttempts = 5;
const maxListedBins = 500;
const storageFullMessage = 'The site has run out of storage space. Please contact an administrator.';
const lockedBinMessage = 'Unlock this bin with its password before changing it.';

export interface CreatedBin {
	id: string;
	binKey: BinKey | null;
}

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

function sealContent(content: string, binKey: BinKey | null): string {
	return binKey ? encryptText(content, binKey) : content;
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
): Promise<ValidationResult<CreatedBin>> {
	const imageBytes = input.image?.bytes.byteLength ?? 0;
	if (!(await hasRoomForImage(imageBytes))) return { ok: false, message: storageFullMessage };

	const binKey = settings.visibility === 'password' && settings.password ? await createBinKey(settings.password) : null;
	let image: StoredImage | null = null;
	try {
		if (input.image) image = await storeImage(input.image, binKey);
		const now = new Date();
		const publicId = await insertWithUniqueId({
			name: input.name,
			language: input.language,
			content: sealContent(input.content, binKey),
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
		return { ok: true, value: { id: publicId, binKey } };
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

async function resolveBinKey(
	settings: BinSettingsInput,
	existingKey: BinKey | null
): Promise<ValidationResult<BinKey | null>> {
	if (settings.visibility !== 'password') return { ok: true, value: null };
	if (settings.password) return { ok: true, value: await createBinKey(settings.password) };
	if (existingKey) return { ok: true, value: existingKey };
	return { ok: false, message: 'Enter a password to encrypt this bin.' };
}

async function chooseImageToStore(
	existingBin: BinRecord,
	input: BinInput,
	existingKey: BinKey | null,
	nextKey: BinKey | null
): Promise<ValidationResult<ImageUpload | null>> {
	if (input.image) return { ok: true, value: input.image };
	if (!existingBin.image || existingKey === nextKey) return { ok: true, value: null };
	const existingImage = await readImageUpload(existingBin.image, existingKey);
	if (!existingImage) return { ok: false, message: 'The current image could not be read.' };
	return { ok: true, value: existingImage };
}

export async function updateBin(
	binId: string,
	ownerId: string,
	input: BinInput,
	settings: BinSettingsInput,
	currentKey: BinKey | null
): Promise<ValidationResult<BinKey | null>> {
	const existingBin = await findBinRecord(binId);
	if (!existingBin || existingBin.ownerId !== ownerId || !isSameKindOfBin(existingBin, input)) {
		return { ok: false, message: 'Bin not found.' };
	}

	const isCurrentlyEncrypted = isEncryptedBin(existingBin);
	if (isCurrentlyEncrypted && !currentKey) return { ok: false, message: lockedBinMessage };
	const existingKey = isCurrentlyEncrypted ? currentKey : null;

	const nextKey = await resolveBinKey(settings, existingKey);
	if (!nextKey.ok) return nextKey;
	const imageToStore = await chooseImageToStore(existingBin, input, existingKey, nextKey.value);
	if (!imageToStore.ok) return imageToStore;

	const oldImageBytes = existingBin.image?.sizeBytes ?? 0;
	const newImageBytes = imageToStore.value?.bytes.byteLength ?? oldImageBytes;
	if (imageToStore.value && !(await hasRoomForImage(newImageBytes, oldImageBytes))) {
		return { ok: false, message: storageFullMessage };
	}

	const { bins } = await getDatabase();
	let newImage: StoredImage | null = null;
	try {
		if (imageToStore.value) newImage = await storeImage(imageToStore.value, nextKey.value);
		const changes: BinChanges = {
			name: input.name,
			language: input.language,
			content: sealContent(input.content, nextKey.value),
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
	return { ok: true, value: nextKey.value };
}
