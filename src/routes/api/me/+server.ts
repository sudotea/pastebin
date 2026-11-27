import { json } from '@sveltejs/kit';
import { getAccountStats } from '#lib/server/accountStats.ts';
import { requireApiUser } from '#lib/server/apiBins.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ request }) => {
	const apiUser = await requireApiUser(request);
	return json({
		id: apiUser.id,
		name: apiUser.name,
		email: apiUser.email,
		role: apiUser.role,
		stats: await getAccountStats(apiUser.id)
	});
};
