import { error, fail, redirect } from '@sveltejs/kit';
import { readString, validateDisplayName, validatePassword } from '#lib/server/accountValidation.ts';
import {
	changeUserEmail,
	createUserResetLink,
	deleteUserBins,
	emailUserResetLink,
	getUserDetail,
	renameUser,
	revokeUserApiKeys,
	revokeUserSession,
	setMustChangePassword,
	signOutUser
} from '#lib/server/adminUserTools.ts';
import {
	deleteUser,
	resetUserPassword,
	setUserDisabled,
	setUserRole,
	type AdminResult
} from '#lib/server/adminUsers.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { isEmailEnabled } from '#lib/server/mailer.ts';
import type { Actions, PageServerLoad, RequestEvent } from './$types';

function toActionResponse(result: AdminResult) {
	if (!result.ok) return fail(400, { errorMessage: result.message });
	return { successMessage: result.value };
}

async function readUserAction(event: RequestEvent) {
	const admin = requireAdmin(event);
	return { adminId: admin.id, userId: event.params.id, formData: await event.request.formData() };
}

export const load: PageServerLoad = async (event) => {
	const admin = requireAdmin(event);
	const detail = await getUserDetail(event.params.id);
	if (!detail) error(404, 'User not found');
	return { ...detail, isSelf: detail.user.id === admin.id, isEmailEnabled: isEmailEnabled() };
};

export const actions = {
	setRole: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		const role = readString(formData, 'role') === 'admin' ? 'admin' : 'user';
		return toActionResponse(await setUserRole(adminId, userId, role));
	},

	setDisabled: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		return toActionResponse(
			await setUserDisabled(adminId, userId, readString(formData, 'disabled') === 'true')
		);
	},

	rename: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		const name = validateDisplayName(readString(formData, 'name'), '');
		if (!name) return fail(400, { errorMessage: 'Enter a display name.' });
		return toActionResponse(await renameUser(adminId, userId, name));
	},

	changeEmail: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		return toActionResponse(await changeUserEmail(adminId, userId, readString(formData, 'email')));
	},

	setPassword: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		const password = validatePassword(readString(formData, 'password'));
		if (!password.ok) return fail(400, { errorMessage: password.message });
		const mustChange = readString(formData, 'mustChangePassword') === 'on';
		return toActionResponse(await resetUserPassword(adminId, userId, password.value, mustChange));
	},

	setMustChangePassword: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		const mustChange = readString(formData, 'mustChangePassword') === 'true';
		return toActionResponse(await setMustChangePassword(adminId, userId, mustChange));
	},

	createResetLink: async (event) => {
		const { adminId, userId } = await readUserAction(event);
		const result = await createUserResetLink(adminId, userId, event.url.origin);
		if (!result.ok) return fail(400, { errorMessage: result.message });
		return { resetLink: result.value };
	},

	emailResetLink: async (event) => {
		const { adminId, userId } = await readUserAction(event);
		return toActionResponse(await emailUserResetLink(adminId, userId, event.url.origin));
	},

	revokeSession: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		return toActionResponse(await revokeUserSession(adminId, userId, readString(formData, 'sessionId')));
	},

	signOut: async (event) => {
		const { adminId, userId } = await readUserAction(event);
		return toActionResponse(await signOutUser(adminId, userId));
	},

	revokeApiKeys: async (event) => {
		const { adminId, userId } = await readUserAction(event);
		return toActionResponse(await revokeUserApiKeys(adminId, userId));
	},

	deleteBins: async (event) => {
		const { adminId, userId } = await readUserAction(event);
		return toActionResponse(await deleteUserBins(adminId, userId));
	},

	delete: async (event) => {
		const { adminId, userId, formData } = await readUserAction(event);
		const result = await deleteUser(adminId, userId, readString(formData, 'deleteBins') === 'true');
		if (!result.ok) return fail(400, { errorMessage: result.message });
		redirect(303, '/admin/users');
	}
} satisfies Actions;
