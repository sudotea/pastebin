import { recordPageTiming } from '#lib/server/metrics.ts';
import { isPageRoute } from '#lib/server/pageRoutes.ts';
import { pageTimingLimiter } from '#lib/server/rateLimit.ts';
import type { RequestHandler } from './$types';

const maxBodyBytes = 1024;
const maxDurationMs = 120_000;

function readDuration(value: unknown): number | null {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maxDurationMs
		? value
		: null;
}

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const noContent = new Response(null, { status: 204 });
	if (!pageTimingLimiter(getClientAddress())) return noContent;

	const declaredLength = Number(request.headers.get('content-length') ?? maxBodyBytes + 1);
	if (declaredLength > maxBodyBytes) return noContent;

	const bodyText = await request.text();
	if (bodyText.length > maxBodyBytes) return noContent;

	try {
		const timing = JSON.parse(bodyText);
		const durationMs = readDuration(timing?.durationMs);
		const isKnownKind = timing?.kind === 'load' || timing?.kind === 'navigation';
		const isKnownRoute = typeof timing?.routeKey === 'string' && isPageRoute(timing.routeKey);

		if (durationMs !== null && isKnownKind && isKnownRoute) {
			recordPageTiming({
				routeKey: timing.routeKey,
				kind: timing.kind,
				durationMs,
				firstByteMs: readDuration(timing.firstByteMs)
			});
		}
	} catch {
		return noContent;
	}
	return noContent;
};
