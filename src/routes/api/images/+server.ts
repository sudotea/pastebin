import { error, json } from '@sveltejs/kit';
import { resolveApiUser } from '#lib/server/apiKeys.ts';
import { createBin } from '#lib/server/bins.ts';
import { parseBinSettings } from '#lib/server/binSettings.ts';
import { binLinks } from '#lib/server/binResponses.ts';
import { enforceCreationLimit } from '#lib/server/guards.ts';
import { getSettings } from '#lib/server/settings.ts';
import { readImageRequest, rejectOversizedBody } from '#lib/server/apiRequests.ts';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
	enforceCreationLimit(event);
	const apiUser = await resolveApiUser(event.request);
	const { maxImageBytes } = await getSettings();
	rejectOversizedBody(event.request, maxImageBytes);

	const { name, image, settings } = await readImageRequest(event.request, event.url, maxImageBytes);
	if (!image.ok) error(400, image.message);

	const parsedSettings = parseBinSettings(settings, {
		isSignedIn: apiUser !== null,
		isImage: true,
		isEditing: false,
		hasExistingPassword: false
	});
	if (!parsedSettings.ok) error(400, parsedSettings.message);

	const created = await createBin(
		{ name, language: 'img', content: '', image: image.value },
		apiUser?.id ?? null,
		parsedSettings.value
	);
	if (!created.ok) error(507, created.message);

	return json(
		{
			id: created.value.id,
			mimeType: image.value.mimeType,
			sizeBytes: image.value.bytes.byteLength,
			...binLinks(event.url.origin, created.value.id)
		},
		{ status: 201 }
	);
};
