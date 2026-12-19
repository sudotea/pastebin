import { decryptBytes, encryptBytes, type BinKey } from './binEncryption.ts';
import type { StoredImage } from './database/index.ts';
import { getObject, putObject } from './objectStorage.ts';
import { createSecretToken } from './randomId.ts';
import type { ImageUpload } from './validation.ts';

const encryptedContentType = 'application/octet-stream';

export async function storeImage(image: ImageUpload, binKey: BinKey | null): Promise<StoredImage> {
	const key = `images/${createSecretToken()}`;
	if (binKey) await putObject(key, encryptBytes(image.bytes, binKey), encryptedContentType);
	else await putObject(key, image.bytes, image.mimeType);
	return { key, mimeType: image.mimeType, sizeBytes: image.bytes.byteLength };
}

export async function readEncryptedImage(image: StoredImage, binKey: BinKey): Promise<Uint8Array | null> {
	const storedImage = await getObject(image.key);
	if (!storedImage) return null;
	return decryptBytes(new Uint8Array(await storedImage.arrayBuffer()), binKey);
}

export async function readImageUpload(image: StoredImage, binKey: BinKey | null): Promise<ImageUpload | null> {
	if (binKey) {
		const bytes = await readEncryptedImage(image, binKey);
		return bytes ? { bytes, mimeType: image.mimeType } : null;
	}
	const storedImage = await getObject(image.key);
	if (!storedImage) return null;
	return { bytes: new Uint8Array(await storedImage.arrayBuffer()), mimeType: image.mimeType };
}
