import { fail, redirect } from '@sveltejs/kit';
import { grantAccessCookie } from '#lib/server/binAccess.ts';
import {
	completeView,
	findAccessibleBin,
	isBurnPending,
	toBinDetails
} from '#lib/server/binViewing.ts';
import { loginLimiter } from '#lib/server/rateLimit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, cookies }) => {
	const { bin, access } = await findAccessibleBin(params.id, { viewer: locals.user, cookies });

	if (access === 'needs-password') {
		return { state: 'locked' as const, binId: bin.publicId, bin: null };
	}
	if (isBurnPending(bin, locals.user)) {
		return { state: 'burn' as const, binId: bin.publicId, bin: null };
	}

	await completeView(bin, locals.user);
	return { state: 'visible' as const, binId: bin.publicId, bin: toBinDetails(bin, locals.user) };
};

export const actions = {
	unlock: async (event) => {
		const password = (await event.request.formData()).get('password');
		if (typeof password !== 'string' || !password) {
			return fail(400, { errorMessage: 'Enter the password.' });
		}
		if (!loginLimiter(`bin-password:${event.getClientAddress()}`)) {
			return fail(429, { errorMessage: 'Too many attempts. Try again in a minute.' });
		}
		const result = await findAccessibleBin(event.params.id, {
			viewer: event.locals.user,
			password
		});
		if (result.access !== 'granted') return fail(403, { errorMessage: 'That password is not correct.' });

		await grantAccessCookie(event.cookies, result);
		redirect(303, `/${result.bin.publicId}`);
	},

	reveal: async ({ params, locals, cookies }) => {
		const { bin, access } = await findAccessibleBin(params.id, { viewer: locals.user, cookies });
		if (access !== 'granted') return fail(403, { errorMessage: 'Enter the password first.' });

		const revealedBin = toBinDetails(bin, locals.user);
		await completeView(bin, locals.user);
		return { revealedBin };
	}
} satisfies Actions;
