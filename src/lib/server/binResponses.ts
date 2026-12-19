import { error } from '@sveltejs/kit';
import type { BinKey } from './binEncryption.ts';
import { readEncryptedImage } from './binImages.ts';
import { getObject } from './objectStorage.ts';
import type { StoredImage } from './database/index.ts';

export const rawSecurityHeaders = {
	'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
	'X-Content-Type-Options': 'nosniff',
	'Cache-Control': 'public, max-age=300'
};

async function readImageBody(image: StoredImage, binKey: BinKey | null): Promise<BodyInit> {
	if (binKey) {
		const decryptedBytes = await readEncryptedImage(image, binKey);
		if (!decryptedBytes) error(404, 'Image not found');
		return new Uint8Array(decryptedBytes);
	}
	const storedImage = await getObject(image.key);
	if (!storedImage?.body) error(404, 'Image not found');
	return storedImage.body;
}

export async function imageResponse(
	image: StoredImage,
	fileName: string,
	binKey: BinKey | null
): Promise<Response> {
	const imageBody = await readImageBody(image, binKey);

	const extension = image.mimeType.split('/')[1] ?? 'img';
	const safeFileName = fileName.replace(/[^\w.-]+/g, '_').slice(0, 80) || 'image';

	return new Response(imageBody, {
		headers: {
			...rawSecurityHeaders,
			'Content-Type': image.mimeType,
			'Content-Length': String(image.sizeBytes),
			'Content-Disposition': `inline; filename="${safeFileName}.${extension}"`
		}
	});
}

export function binLinks(origin: string, binId: string) {
	return {
		url: `${origin}/${binId}`,
		rawUrl: `${origin}/${binId}/raw`
	};
}
