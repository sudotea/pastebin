import { isLanguageId, type LanguageId } from '#lib/languages.ts';
import { trimTrailingLines } from '#lib/content.ts';
import { formatBytes, maxContentBytes, maxNameLength } from '#lib/limits.ts';

export interface ImageUpload {
	mimeType: string;
	bytes: Uint8Array;
}

export interface BinInput {
	name: string;
	language: LanguageId;
	content: string;
	image: ImageUpload | null;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; message: string };

function readAscii(bytes: Uint8Array, start: number, end: number): string {
	return String.fromCharCode(...bytes.subarray(start, end));
}

const imageSignatures: { mimeType: string; matches: (bytes: Uint8Array) => boolean }[] = [
	{
		mimeType: 'image/png',
		matches: (bytes) =>
			bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
	},
	{
		mimeType: 'image/jpeg',
		matches: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
	},
	{
		mimeType: 'image/gif',
		matches: (bytes) => readAscii(bytes, 0, 4) === 'GIF8'
	},
	{
		mimeType: 'image/webp',
		matches: (bytes) => readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 12) === 'WEBP'
	}
];

export function detectImageType(bytes: Uint8Array): string | null {
	return imageSignatures.find((signature) => signature.matches(bytes))?.mimeType ?? null;
}

export function cleanText(value: unknown, maxLength: number): string {
	const text = typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f]/g, '').trim() : '';
	return text.slice(0, maxLength);
}

export function cleanName(value: unknown): string {
	return cleanText(value, maxNameLength) || 'Untitled';
}

export function validateContent(value: unknown): ValidationResult<string> {
	const rawContent = typeof value === 'string' ? value : '';
	if (!rawContent.trim()) return { ok: false, message: 'The bin is empty.' };
	const content = trimTrailingLines(rawContent);
	if (Buffer.byteLength(content) > maxContentBytes) {
		return { ok: false, message: `The bin is too large. The limit is ${formatBytes(maxContentBytes)}.` };
	}
	return { ok: true, value: content };
}

export async function validateImage(
	value: unknown,
	maxImageBytes: number
): Promise<ValidationResult<ImageUpload>> {
	if (!(value instanceof File) || value.size === 0) {
		return { ok: false, message: 'Choose an image to upload.' };
	}
	return validateImageBytes(new Uint8Array(await value.arrayBuffer()), maxImageBytes);
}

export function validateImageBytes(
	bytes: Uint8Array,
	maxImageBytes: number
): ValidationResult<ImageUpload> {
	if (bytes.byteLength === 0) return { ok: false, message: 'Choose an image to upload.' };
	if (bytes.byteLength > maxImageBytes) {
		return { ok: false, message: `The image is too large. The limit is ${formatBytes(maxImageBytes)}.` };
	}

	const mimeType = detectImageType(bytes);
	if (!mimeType) {
		return { ok: false, message: 'Only PNG, JPEG, GIF and WebP images are allowed.' };
	}
	return { ok: true, value: { mimeType, bytes } };
}

function hasUploadedFile(value: FormDataEntryValue | null): boolean {
	return value instanceof File && value.size > 0;
}

export async function parseBinForm(
	formData: FormData,
	maxImageBytes: number,
	isImageRequired = true
): Promise<ValidationResult<BinInput>> {
	const language = formData.get('language');
	if (!isLanguageId(language)) return { ok: false, message: 'Unknown language.' };

	const name = cleanName(formData.get('name'));

	if (language === 'img') {
		const uploadedImage = formData.get('image');
		if (!isImageRequired && !hasUploadedFile(uploadedImage)) {
			return { ok: true, value: { name, language, content: '', image: null } };
		}
		const image = await validateImage(uploadedImage, maxImageBytes);
		if (!image.ok) return image;
		return { ok: true, value: { name, language, content: '', image: image.value } };
	}

	const content = validateContent(formData.get('content'));
	if (!content.ok) return content;
	return { ok: true, value: { name, language, content: content.value, image: null } };
}
