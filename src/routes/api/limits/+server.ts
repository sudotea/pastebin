import { json } from '@sveltejs/kit';
import { anonymousBinLifetimeMs, expiryChoices, minBinPasswordLength } from '#lib/binOptions.ts';
import { allowedImageTypes, maxContentBytes, maxNameLength } from '#lib/limits.ts';
import { binCreationsPerMinute } from '#lib/server/rateLimit.ts';
import { getSettings } from '#lib/server/settings.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	const { maxImageBytes } = await getSettings();
	return json({
		maxContentBytes,
		maxImageBytes,
		maxNameLength,
		minBinPasswordLength,
		allowedImageTypes,
		createRequestsPerMinute: binCreationsPerMinute,
		anonymousBinLifetimeSeconds: anonymousBinLifetimeMs / 1000,
		expiryChoices: expiryChoices.map((choice) => ({
			id: choice.id,
			label: choice.label,
			seconds: choice.durationMs === null ? null : choice.durationMs / 1000
		}))
	});
};
