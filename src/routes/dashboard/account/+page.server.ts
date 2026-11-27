import { error, fail, redirect } from '@sveltejs/kit';
import { changeEmail, deleteOwnAccount } from '#lib/server/accountManagement.ts';
import {
	readString,
	validateDisplayName,
	validatePassword
} from '#lib/server/accountValidation.ts';
import { setFlashMessage } from '#lib/server/flashMessage.ts';
import { requireUser } from '#lib/server/guards.ts';
import { verifyPassword } from '#lib/server/passwords.ts';
import { accountLimiter } from '#lib/server/rateLimit.ts';
import {
	deleteSessionForUser,
	deleteSessionsForUser,
	listSessionsForUser
} from '#lib/server/sessions.ts';
import { findUserById, setPassword, updateProfileName } from '#lib/server/users.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

async function loadAccount(userId: string) {
	const account = await findUserById(userId);
	if (!account) error(404, 'Account not found');
	return account;
}

function checkAttemptLimit(userId: string, actionName: string) {
	return accountLimiter(`${actionName}:${userId}`);
}

async function readAccountAction(event: RequestEvent) {
	const user = requireUser(event);
	return { user, account: await loadAccount(user.id), formData: await event.request.formData() };
}

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const [account, sessions] = await Promise.all([
		loadAccount(user.id),
		listSessionsForUser(user.id, event.cookies)
	]);
	return {
		sessions,
		account: {
			email: account.email,
			name: account.name,
			role: account.role,
			hasPassword: Boolean(account.passwordHash),
			hasSingleSignOn: Boolean(account.singleSignOnId),
			mustChangePassword: account.mustChangePassword,
			createdAt: account.createdAt.toISOString()
		}
	};
};

export const actions = {
	updateName: async (event) => {
		const { user, formData } = await readAccountAction(event);
		const name = validateDisplayName(readString(formData, 'name'), user.email.split('@')[0]);
		await updateProfileName(user.id, name);
		return { successMessage: 'Your display name has been updated.' };
	},

	changePassword: async (event) => {
		const { user, account, formData } = await readAccountAction(event);
		if (!checkAttemptLimit(user.id, 'password')) {
			return fail(429, { errorMessage: 'Too many attempts. Try again later.' });
		}

		if (account.passwordHash) {
			const currentPassword = readString(formData, 'currentPassword');
			if (!(await verifyPassword(currentPassword, account.passwordHash))) {
				return fail(400, { errorMessage: 'Your current password is incorrect.' });
			}
		}

		const password = validatePassword(
			readString(formData, 'newPassword'),
			readString(formData, 'passwordConfirmation')
		);
		if (!password.ok) return fail(400, { errorMessage: password.message });

		await setPassword(account.id, password.value);
		await deleteSessionsForUser(account.id, event.cookies);
		return { successMessage: 'Your password has been changed. Other devices were signed out.' };
	},

	changeEmail: async (event) => {
		const { user, account, formData } = await readAccountAction(event);
		if (!checkAttemptLimit(user.id, 'email')) {
			return fail(429, { errorMessage: 'Too many attempts. Try again later.' });
		}
		const result = await changeEmail(
			account,
			readString(formData, 'email'),
			readString(formData, 'password')
		);
		if (!result.ok) return fail(400, { errorMessage: result.message });
		return { successMessage: result.value };
	},

	revokeSession: async (event) => {
		const { user, formData } = await readAccountAction(event);
		const wasRevoked = await deleteSessionForUser(user.id, readString(formData, 'sessionId'));
		if (!wasRevoked) return fail(404, { errorMessage: 'That session has already ended.' });
		return { successMessage: 'The device has been signed out.' };
	},

	signOutOtherDevices: async (event) => {
		const user = requireUser(event);
		await deleteSessionsForUser(user.id, event.cookies);
		return { successMessage: 'All other devices have been signed out.' };
	},

	deleteAccount: async (event) => {
		const { user, account, formData } = await readAccountAction(event);
		if (!checkAttemptLimit(user.id, 'delete')) {
			return fail(429, { errorMessage: 'Too many attempts. Try again later.' });
		}
		const result = await deleteOwnAccount(account, event.cookies, {
			password: readString(formData, 'password'),
			typedEmail: readString(formData, 'confirmEmail'),
			deleteBins: readString(formData, 'binChoice') === 'delete'
		});
		if (!result.ok) return fail(400, { errorMessage: result.message });

		setFlashMessage(event.cookies, result.value, 'success');
		redirect(303, '/login');
	}
} satisfies Actions;
