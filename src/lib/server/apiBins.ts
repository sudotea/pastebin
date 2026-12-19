import { error } from '@sveltejs/kit';
import { authenticateApiKey } from './apiKeys.ts';
import { checkBinAccess, readPasswordHeader, type AccessResult } from './binAccess.ts';
import type { BinKey } from './binEncryption.ts';
import { parseBinSettings, type RawBinSettings } from './binSettings.ts';
import { findBinRecord, updateBin } from './bins.ts';
import type { BinRecord } from './database/index.ts';
import { cleanName, validateContent, type ImageUpload } from './validation.ts';
import { isLanguageId } from '#lib/languages.ts';
import type { SessionUser } from '#lib/types.ts';

export interface BinUpdateRequest extends RawBinSettings {
	name?: unknown;
	language?: unknown;
	content?: unknown;
}

export async function requireApiUser(request: Request): Promise<SessionUser> {
	const user = await authenticateApiKey(request);
	if (!user) error(401, 'Send a valid API key in the Authorization header');
	return user;
}

export async function findOwnedBin(binId: string, user: SessionUser, request: Request): Promise<AccessResult> {
	const bin = await findBinRecord(binId);
	if (!bin || bin.ownerId !== user.id) error(404, 'Bin not found');
	const result = await checkBinAccess(bin, { viewer: user, password: readPasswordHeader(request) });
	if (result.access !== 'granted') error(401, 'Send the bin password in the X-Bin-Password header');
	return result;
}

function settingsForUpdate(bin: BinRecord, changes: RawBinSettings, isImage: boolean) {
	const settings = parseBinSettings(
		{
			visibility: changes.visibility ?? bin.visibility,
			password: changes.password,
			expiry: changes.expiry ?? 'keep'
		},
		{ isSignedIn: true, isImage, isEditing: true, hasExistingPassword: bin.passwordHash !== null }
	);
	if (!settings.ok) error(400, settings.message);
	return settings.value;
}

export async function applyBinUpdate(
	bin: BinRecord,
	user: SessionUser,
	changes: BinUpdateRequest,
	binKey: BinKey | null
): Promise<BinKey | null> {
	const isImage = bin.language === 'img';
	const language = changes.language ?? bin.language;
	if (!isLanguageId(language) || (language === 'img') !== isImage) {
		error(400, isImage ? 'Image bins cannot change language' : 'Unknown or unsupported language');
	}

	let content = bin.content;
	if (changes.content !== undefined) {
		if (isImage) error(400, 'Image bins have no text content. Use PUT /api/images/:id instead');
		const validContent = validateContent(changes.content);
		if (!validContent.ok) error(400, validContent.message);
		content = validContent.value;
	}

	const name = changes.name === undefined ? bin.name : cleanName(changes.name);
	const settings = settingsForUpdate(bin, changes, isImage);
	const result = await updateBin(bin.publicId, user.id, { name, language, content, image: null }, settings, binKey);
	if (!result.ok) error(400, result.message);
	return result.value;
}

export async function replaceBinImage(
	bin: BinRecord,
	user: SessionUser,
	image: ImageUpload,
	binKey: BinKey | null
) {
	if (bin.language !== 'img') error(400, 'This is a text bin. Use PATCH /api/bins/:id instead');
	const settings = settingsForUpdate(bin, {}, true);
	const result = await updateBin(
		bin.publicId,
		user.id,
		{ name: bin.name, language: 'img', content: '', image },
		settings,
		binKey
	);
	if (!result.ok) error(507, result.message);
}
