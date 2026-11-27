import { fail, redirect } from '@sveltejs/kit';
import {
	readString,
	validateDisplayName,
	validateEmail,
	validatePassword
} from '#lib/server/accountValidation.ts';
import { registrationLimiter } from '#lib/server/rateLimit.ts';
import { createSession } from '#lib/server/sessions.ts';
import { hasAnyUsers, isRegistrationOpen, registerLocalUser } from '#lib/server/users.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return {
		registrationOpen: await isRegistrationOpen(),
		isFirstUser: !(await hasAnyUsers())
	};
};

export const actions = {
	default: async (event) => {
		const { request, getClientAddress } = event;
		const formData = await request.formData();
		const emailInput = readString(formData, 'email');
		const nameInput = readString(formData, 'name');
		const fieldValues = { email: emailInput, name: nameInput };

		if (!registrationLimiter(getClientAddress())) {
			return fail(429, { ...fieldValues, errorMessage: 'Too many accounts created. Try again later.' });
		}

		const email = validateEmail(emailInput);
		if (!email.ok) return fail(400, { ...fieldValues, errorMessage: email.message });

		const password = validatePassword(
			readString(formData, 'password'),
			readString(formData, 'passwordConfirmation')
		);
		if (!password.ok) return fail(400, { ...fieldValues, errorMessage: password.message });

		const name = validateDisplayName(nameInput, email.value.split('@')[0]);
		const result = await registerLocalUser(email.value, name, password.value);
		if (!result.ok) return fail(400, { ...fieldValues, errorMessage: result.message });

		await createSession(event, result.user.id);
		redirect(303, result.user.role === 'admin' ? '/admin' : '/');
	}
} satisfies Actions;
