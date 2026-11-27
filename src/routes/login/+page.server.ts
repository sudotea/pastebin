import { fail, redirect } from '@sveltejs/kit';
import { readString } from '#lib/server/accountValidation.ts';
import { takeFlashMessage } from '#lib/server/flashMessage.ts';
import { safeRedirectPath } from '#lib/server/guards.ts';
import { accountLimiter, loginLimiter } from '#lib/server/rateLimit.ts';
import { createSession } from '#lib/server/sessions.ts';
import { authenticateLocalUser, isRegistrationOpen, normalizeEmail } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, cookies }) => {
	const redirectTo = safeRedirectPath(url.searchParams.get('redirectTo'));
	if (locals.user) redirect(303, redirectTo);

	return {
		redirectTo,
		registrationOpen: await isRegistrationOpen(),
		flashMessage: takeFlashMessage(cookies)
	};
};

export const actions = {
	default: async (event) => {
		const { request, url, getClientAddress } = event;
		const formData = await request.formData();
		const email = readString(formData, 'email');
		const password = readString(formData, 'password');

		const isAllowed =
			loginLimiter(getClientAddress()) && accountLimiter(`login:${normalizeEmail(email)}`);
		if (!isAllowed) {
			return fail(429, { email, errorMessage: 'Too many sign in attempts. Try again later.' });
		}

		const result = await authenticateLocalUser(email, password);
		if (!result.ok) return fail(400, { email, errorMessage: result.message });

		await createSession(event, result.user.id);
		redirect(303, safeRedirectPath(url.searchParams.get('redirectTo')));
	}
} satisfies Actions;
