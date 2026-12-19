import { error, json } from '@sveltejs/kit';
import { findOwnedBin, replaceBinImage, requireApiUser } from '#lib/server/apiBins.ts';
import { readImageRequest, rejectOversizedBody } from '#lib/server/apiRequests.ts';
import { binLinks } from '#lib/server/binResponses.ts';
import { enforceCreationLimit } from '#lib/server/guards.ts';
import { getSettings } from '#lib/server/settings.ts';
import { resolveApiUser } from '#lib/server/apiKeys.ts';
import { readPasswordHeader } from '#lib/server/binAccess.ts';
import { imageResponse } from '#lib/server/binResponses.ts';
import { completeView, findAccessibleBin } from '#lib/server/binViewing.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request, getClientAddress }) => {
	const apiUser = await resolveApiUser(request);
	const { bin, access, binKey } = await findAccessibleBin(params.id, {
		viewer: apiUser,
		password: readPasswordHeader(request),
		clientAddress: getClientAddress()
	});
	if (!bin.image || bin.language !== 'img') error(404, 'Image not found');
	if (access !== 'granted') error(401, 'Send the bin password in the X-Bin-Password header');

	const response = await imageResponse(bin.image, bin.name, binKey);
	await completeView(bin, apiUser);
	if (bin.visibility !== 'link') response.headers.set('Cache-Control', 'private, no-store');
	return response;
};

export const PUT: RequestHandler = async (event) => {
	enforceCreationLimit(event);
	const apiUser = await requireApiUser(event.request);
	const { bin, binKey } = await findOwnedBin(event.params.id, apiUser, event.request);
	const { maxImageBytes } = await getSettings();
	rejectOversizedBody(event.request, maxImageBytes);

	const { image } = await readImageRequest(event.request, event.url, maxImageBytes);
	if (!image.ok) error(400, image.message);

	await replaceBinImage(bin, apiUser, image.value, binKey);
	return json({
		id: bin.publicId,
		mimeType: image.value.mimeType,
		sizeBytes: image.value.bytes.byteLength,
		...binLinks(event.url.origin, bin.publicId)
	});
};
