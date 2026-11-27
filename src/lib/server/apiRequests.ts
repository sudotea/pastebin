import { error } from '@sveltejs/kit';
import type { RawBinSettings } from './binSettings.ts';
import {
	cleanName,
	validateImage,
	validateImageBytes,
	type ImageUpload,
	type ValidationResult
} from './validation.ts';
import { formatBytes } from '#lib/limits.ts';

export interface ImageRequest {
	name: string;
	image: ValidationResult<ImageUpload>;
	settings: RawBinSettings;
}

function readSettings(values: { get(name: string): unknown }): RawBinSettings {
	return {
		visibility: values.get('visibility') ?? undefined,
		password: values.get('password') ?? undefined,
		expiry: values.get('expiry') ?? undefined
	};
}

export function rejectOversizedBody(request: Request, maxImageBytes: number) {
	const declaredLength = Number(request.headers.get('content-length') ?? 0);
	const multipartOverhead = 64 * 1024;
	if (declaredLength > maxImageBytes + multipartOverhead) {
		error(413, `The image is too large. The limit is ${formatBytes(maxImageBytes)}.`);
	}
}

export async function readImageRequest(request: Request, url: URL, maxImageBytes: number): Promise<ImageRequest> {
	const contentType = request.headers.get('content-type') ?? '';

	if (contentType.startsWith('multipart/form-data')) {
		const formData = await request.formData();
		return {
			name: cleanName(formData.get('name')),
			image: await validateImage(formData.get('image'), maxImageBytes),
			settings: readSettings(formData)
		};
	}

	if (contentType.startsWith('image/') || contentType === 'application/octet-stream') {
		const bytes = new Uint8Array(await request.arrayBuffer());
		return {
			name: cleanName(url.searchParams.get('name')),
			image: validateImageBytes(bytes, maxImageBytes),
			settings: {
				...readSettings(url.searchParams),
				password: request.headers.get('x-bin-password') ?? undefined
			}
		};
	}

	error(415, 'Send the image as multipart/form-data or as the raw file with an image Content-Type');
}

export async function readJsonBody<T extends object>(
	request: Request,
	isOptional = false
): Promise<Partial<T>> {
	const bodyText = await request.text();
	if (isOptional && !bodyText.trim()) return {};
	if (!request.headers.get('content-type')?.includes('application/json')) {
		error(415, 'Content-Type must be application/json');
	}
	try {
		const body = JSON.parse(bodyText);
		if (typeof body !== 'object' || body === null || Array.isArray(body)) throw new Error('Not an object');
		return body;
	} catch {
		error(400, 'Request body must be a JSON object');
	}
}
