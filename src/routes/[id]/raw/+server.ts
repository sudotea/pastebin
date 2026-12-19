import { error } from '@sveltejs/kit';
import { readPasswordHeader } from '#lib/server/binAccess.ts';
import { imageResponse, rawSecurityHeaders } from '#lib/server/binResponses.ts';
import { completeView, findAccessibleBin } from '#lib/server/binViewing.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, locals, cookies, request, getClientAddress }) => {
	const { bin, access, binKey } = await findAccessibleBin(params.id, {
		viewer: locals.user,
		cookies,
		password: readPasswordHeader(request),
		clientAddress: getClientAddress()
	});
	if (access !== 'granted') error(401, 'This bin is password protected');

	const cacheHeaders =
		bin.visibility === 'link' && !bin.burnAfterReading
			? {}
			: { 'Cache-Control': 'private, no-store' };

	if (bin.language !== 'img') {
		await completeView(bin, locals.user);
		return new Response(bin.content, {
			headers: { ...rawSecurityHeaders, ...cacheHeaders, 'Content-Type': 'text/plain; charset=utf-8' }
		});
	}

	if (!bin.image) error(404, 'Image not found');
	const response = await imageResponse(bin.image, bin.name, binKey);
	await completeView(bin, locals.user);
	for (const [name, value] of Object.entries(cacheHeaders)) response.headers.set(name, value);
	return response;
};
