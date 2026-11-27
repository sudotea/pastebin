import { fail } from '@sveltejs/kit';
import {
	readString,
	validateDisplayName,
	validateEmail,
	validatePassword
} from '#lib/server/accountValidation.ts';
import { adminPageSize } from '#lib/server/adminBins.ts';
import { createUserAsAdmin } from '#lib/server/adminUserTools.ts';
import { listUsers } from '#lib/server/adminUsers.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { readListQuery } from '#lib/server/listQuery.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const admin = requireAdmin(event);
	const { search, currentPage } = readListQuery(event.url);
	const { users, totalCount } = await listUsers(search, currentPage);
	return { users, totalCount, search, currentPage, pageSize: adminPageSize, currentAdminId: admin.id };
};

export const actions = {
	create: async (event) => {
		requireAdmin(event);
		const formData = await event.request.formData();
		const email = validateEmail(readString(formData, 'email'));
		if (!email.ok) return fail(400, { errorMessage: email.message });
		const password = validatePassword(readString(formData, 'password'));
		if (!password.ok) return fail(400, { errorMessage: password.message });
		const name = validateDisplayName(readString(formData, 'name'), email.value.split('@')[0]);
		const role = readString(formData, 'role') === 'admin' ? 'admin' : 'user';
		const result = await createUserAsAdmin(email.value, name, password.value, role);
		if (!result.ok) return fail(400, { errorMessage: result.message });
		return { successMessage: result.value };
	}
} satisfies Actions;
