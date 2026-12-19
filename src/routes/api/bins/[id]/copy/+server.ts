import { error, json } from '@sveltejs/kit';
import { resolveApiUser } from '#lib/server/apiKeys.ts';
import { readJsonBody } from '#lib/server/apiRequests.ts';
import { readPasswordHeader } from '#lib/server/binAccess.ts';
import { binLinks } from '#lib/server/binResponses.ts';
import { parseBinSettings, type RawBinSettings } from '#lib/server/binSettings.ts';
import { findAccessibleBin, isBurnPending } from '#lib/server/binViewing.ts';
import { createBin } from '#lib/server/bins.ts';
import { enforceCreationLimit } from '#lib/server/guards.ts';
import { cleanName } from '#lib/server/validation.ts';
import { maxNameLength } from '#lib/limits.ts';
import type { RequestHandler } from './$types';

interface CopyRequest extends RawBinSettings {
	name?: unknown;
}

export const POST: RequestHandler = async (event) => {
	enforceCreationLimit(event);
	const apiUser = await resolveApiUser(event.request);
	const { bin, access } = await findAccessibleBin(event.params.id, {
		viewer: apiUser,
		password: readPasswordHeader(event.request),
		clientAddress: event.getClientAddress()
	});
	if (access !== 'granted') error(401, 'Send the bin password in the X-Bin-Password header');
	if (bin.language === 'img') error(400, 'Image bins cannot be copied');
	if (isBurnPending(bin, apiUser)) error(400, 'Bins that burn after reading cannot be copied');

	const body = await readJsonBody<CopyRequest>(event.request, true);
	const settings = parseBinSettings(
		{ visibility: body.visibility, password: body.password, expiry: body.expiry },
		{ isSignedIn: apiUser !== null, isImage: false, isEditing: false, hasExistingPassword: false }
	);
	if (!settings.ok) error(400, settings.message);

	const name = body.name === undefined ? `Copy of ${bin.name}`.slice(0, maxNameLength) : cleanName(body.name);
	const created = await createBin(
		{ name, language: bin.language, content: bin.content, image: null },
		apiUser?.id ?? null,
		settings.value
	);
	if (!created.ok) error(507, created.message);

	const binId = created.value.id;
	return json({ id: binId, ...binLinks(event.url.origin, binId) }, { status: 201 });
};
