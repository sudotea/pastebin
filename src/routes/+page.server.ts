import { maxNameLength } from '#lib/limits.ts';
import { checkBinAccess } from '#lib/server/binAccess.ts';
import { isBurnPending } from '#lib/server/binViewing.ts';
import { findBinRecord } from '#lib/server/bins.ts';
import { createBinFromForm } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

async function findCopySource(binId: string | null, event: Parameters<PageServerLoad>[0]) {
	if (!binId) return null;
	const bin = await findBinRecord(binId);
	if (!bin || bin.language === 'img' || isBurnPending(bin, event.locals.user)) return null;
	const { access, bin: openedBin } = await checkBinAccess(bin, {
		viewer: event.locals.user,
		cookies: event.cookies
	});
	if (access !== 'granted') return null;
	return {
		name: `Copy of ${openedBin.name}`.slice(0, maxNameLength),
		language: openedBin.language,
		content: openedBin.content
	};
}

export const load: PageServerLoad = async (event) => {
	return { copySource: await findCopySource(event.url.searchParams.get('copy'), event) };
};

export const actions = {
	default: createBinFromForm
} satisfies Actions;
