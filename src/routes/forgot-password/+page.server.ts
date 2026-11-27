import { fail, redirect } from '@sveltejs/kit';
import { readString, validateEmail } from '#lib/server/accountValidation.ts';
import { isEmailEnabled } from '#lib/server/mailer.ts';
import { emailResetLink } from '#lib/server/passwordResets.ts';
import { accountLimiter, loginLimiter } from '#lib/server/rateLimit.ts';
import { findUserByEmail } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

const sentMessage =
	'If an account uses that email, a reset link is on its way. It expires in 1 hour.';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.user) redirect(303, '/dashboard/account');
	return { isEmailEnabled: isEmailEnabled() };
};

export const actions = {
	default: async ({ request, url, getClientAddress }) => {
		if (!isEmailEnabled()) return fail(400, { errorMessage: 'Email is not set up on this site.' });

		const email = validateEmail(readString(await request.formData(), 'email'));
		if (!email.ok) return fail(400, { errorMessage: email.message });

		const isAllowed =
			loginLimiter(`reset:${getClientAddress()}`) && accountLimiter(`reset:${email.value}`);
		if (!isAllowed) return fail(429, { errorMessage: 'Too many requests. Try again later.' });

		const user = await findUserByEmail(email.value);
		if (user && !user.disabled) {
			try {
				await emailResetLink(user, url.origin);
			} catch (sendError) {
				console.error('Sending password reset email failed', sendError);
				return fail(502, { errorMessage: 'The email could not be sent. Try again later.' });
			}
		}
		return { successMessage: sentMessage };
	}
} satisfies Actions;
