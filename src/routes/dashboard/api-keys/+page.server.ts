import { fail } from '@sveltejs/kit';
import { readString } from '#lib/server/accountValidation.ts';
import { createApiKey, listApiKeys, revokeApiKey } from '#lib/server/apiKeys.ts';
import { requireUser } from '#lib/server/guards.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	return { apiKeys: await listApiKeys(user.id) };
};

export const actions = {
	create: async (event) => {
		const user = requireUser(event);
		const name = readString(await event.request.formData(), 'name');
		const created = await createApiKey(user.id, name);
		if (!created.ok) return fail(400, { errorMessage: created.message });
		return { newKey: created.value };
	},

	revoke: async (event) => {
		const user = requireUser(event);
		const keyId = readString(await event.request.formData(), 'id');
		if (!(await revokeApiKey(user.id, keyId))) return fail(404, { errorMessage: 'API key not found.' });
		return { successMessage: 'The API key has been revoked.' };
	}
} satisfies Actions;
