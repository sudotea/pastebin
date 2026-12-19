import { error, json } from '@sveltejs/kit';
import { applyBinUpdate, findOwnedBin, requireApiUser, type BinUpdateRequest } from '#lib/server/apiBins.ts';
import { resolveApiUser } from '#lib/server/apiKeys.ts';
import { readJsonBody } from '#lib/server/apiRequests.ts';
import { openBin, readPasswordHeader } from '#lib/server/binAccess.ts';
import { deleteOwnBin } from '#lib/server/binRemoval.ts';
import { binLinks } from '#lib/server/binResponses.ts';
import { completeView, findAccessibleBin, toBinDetails } from '#lib/server/binViewing.ts';
import { findBinRecord } from '#lib/server/bins.ts';
import { enforceCreationLimit } from '#lib/server/guards.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, request, url, getClientAddress }) => {
	const apiUser = await resolveApiUser(request);
	const { bin, access } = await findAccessibleBin(params.id, {
		viewer: apiUser,
		password: readPasswordHeader(request),
		clientAddress: getClientAddress()
	});
	if (access !== 'granted') error(401, 'Send the bin password in the X-Bin-Password header');

	const { isOwner, canManage, isEmbeddable, ...details } = toBinDetails(bin, apiUser);
	await completeView(bin, apiUser);

	return json({
		...details,
		viewCount: isOwner ? details.viewCount : undefined,
		lastViewedAt: isOwner ? details.lastViewedAt : undefined,
		content: bin.language === 'img' ? null : bin.content,
		...binLinks(url.origin, bin.publicId)
	});
};

export const PATCH: RequestHandler = async (event) => {
	enforceCreationLimit(event);
	const apiUser = await requireApiUser(event.request);
	const { bin, binKey } = await findOwnedBin(event.params.id, apiUser, event.request);
	const changes = await readJsonBody<BinUpdateRequest>(event.request);

	const newBinKey = await applyBinUpdate(bin, apiUser, changes, binKey);
	const storedBin = await findBinRecord(bin.publicId);
	const updatedBin = storedBin ? openBin(storedBin, newBinKey) : null;
	if (!updatedBin) error(404, 'Bin not found');

	const { isOwner, canManage, isEmbeddable, ...details } = toBinDetails(updatedBin, apiUser);
	return json({
		...details,
		content: updatedBin.language === 'img' ? null : updatedBin.content,
		...binLinks(event.url.origin, updatedBin.publicId)
	});
};

export const DELETE: RequestHandler = async ({ params, request }) => {
	const apiUser = await requireApiUser(request);
	if (!(await deleteOwnBin(params.id, apiUser.id))) error(404, 'Bin not found');
	return new Response(null, { status: 204 });
};
