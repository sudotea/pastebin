import { fail, redirect } from '@sveltejs/kit';
import { readString, validatePassword } from '#lib/server/accountValidation.ts';
import { setFlashMessage } from '#lib/server/flashMessage.ts';
import { completePasswordReset, findResetUser } from '#lib/server/passwordResets.ts';
import { loginLimiter } from '#lib/server/rateLimit.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const user = await findResetUser(params.token);
	return { email: user?.email ?? null };
};

export const actions = {
	default: async ({ params, request, cookies, getClientAddress }) => {
		if (!loginLimiter(`reset-password:${getClientAddress()}`)) {
			return fail(429, { errorMessage: 'Too many attempts. Try again in a minute.' });
		}

		const formData = await request.formData();
		const password = validatePassword(
			readString(formData, 'newPassword'),
			readString(formData, 'passwordConfirmation')
		);
		if (!password.ok) return fail(400, { errorMessage: password.message });

		if (!(await completePasswordReset(params.token, password.value))) {
			return fail(400, { errorMessage: 'This reset link has expired or was already used.' });
		}

		setFlashMessage(cookies, 'Your password has been changed. Sign in with your new password.', 'success');
		redirect(303, '/login');
	}
} satisfies Actions;
