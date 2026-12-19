import { error, json } from '@sveltejs/kit';
import { codeLanguages, isLanguageId } from '#lib/languages.ts';
import { isBinSort } from '#lib/binOptions.ts';
import { requireApiUser } from '#lib/server/apiBins.ts';
import { resolveApiUser } from '#lib/server/apiKeys.ts';
import { readJsonBody } from '#lib/server/apiRequests.ts';
import { binLinks } from '#lib/server/binResponses.ts';
import { parseBinSettings } from '#lib/server/binSettings.ts';
import { createBin, listBinsByOwner } from '#lib/server/bins.ts';
import { enforceCreationLimit } from '#lib/server/guards.ts';
import { cleanName, validateContent } from '#lib/server/validation.ts';
import type { RequestHandler } from './$types';

interface CreateBinRequest {
	name?: unknown;
	language?: unknown;
	content?: unknown;
	visibility?: unknown;
	password?: unknown;
	expiry?: unknown;
	burnAfterReading?: unknown;
}

const supportedLanguages = codeLanguages.map((language) => language.id);

export const POST: RequestHandler = async (event) => {
	enforceCreationLimit(event);
	const apiUser = await resolveApiUser(event.request);
	const body = await readJsonBody<CreateBinRequest>(event.request);

	const language = body.language ?? 'txt';
	if (!isLanguageId(language) || language === 'img') {
		error(400, `language must be one of: ${supportedLanguages.join(', ')}`);
	}

	const content = validateContent(body.content);
	if (!content.ok) error(400, content.message);

	const settings = parseBinSettings(body, {
		isSignedIn: apiUser !== null,
		isImage: false,
		isEditing: false,
		hasExistingPassword: false
	});
	if (!settings.ok) error(400, settings.message);

	const created = await createBin(
		{ name: cleanName(body.name), language, content: content.value, image: null },
		apiUser?.id ?? null,
		settings.value
	);
	if (!created.ok) error(507, created.message);

	const binId = created.value.id;
	return json({ id: binId, ...binLinks(event.url.origin, binId) }, { status: 201 });
};

const maxPageSize = 100;

function readNumber(value: string | null, fallback: number, max: number): number {
	const parsed = Number.parseInt(value ?? '', 10);
	return Number.isFinite(parsed) && parsed >= 0 ? Math.min(parsed, max) : fallback;
}

export const GET: RequestHandler = async ({ request, url }) => {
	const apiUser = await requireApiUser(request);
	const params = url.searchParams;
	const languageParam = params.get('language');
	const sortParam = params.get('sort');
	const limit = readNumber(params.get('limit'), 50, maxPageSize) || 50;
	const offset = readNumber(params.get('offset'), 0, 100_000);

	const bins = await listBinsByOwner(
		apiUser.id,
		{
			search: (params.get('q') ?? '').trim().slice(0, 100),
			language: isLanguageId(languageParam) ? languageParam : null,
			sort: isBinSort(sortParam) ? sortParam : 'newest',
			offset
		},
		limit
	);

	return json({
		bins: bins.map((bin) => ({ ...bin, ...binLinks(url.origin, bin.id) })),
		limit,
		offset,
		hasMore: bins.length === limit
	});
};
