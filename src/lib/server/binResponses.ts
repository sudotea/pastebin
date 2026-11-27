import { error } from '@sveltejs/kit';
import { getObject } from './objectStorage.ts';
import type { StoredImage } from './database/index.ts';

export const rawSecurityHeaders = {
	'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
	'X-Content-Type-Options': 'nosniff',
	'Cache-Control': 'public, max-age=300'
};

export async function imageResponse(image: StoredImage, fileName: string): Promise<Response> {
	const storedImage = await getObject(image.key);
	if (!storedImage?.body) error(404, 'Image not found');

	const extension = image.mimeType.split('/')[1] ?? 'img';
	const safeFileName = fileName.replace(/[^\w.-]+/g, '_').slice(0, 80) || 'image';

	return new Response(storedImage.body, {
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
