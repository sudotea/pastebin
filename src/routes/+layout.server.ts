import { getSingleSignOnName } from '#lib/server/openIdConnect.ts';
import { getSettings } from '#lib/server/settings.ts';
import type { PublicSiteSettings } from '#lib/types.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals }) => {
	const settings = await getSettings();
	const siteSettings: PublicSiteSettings = {
		registrationEnabled: settings.registrationEnabled,
		maxImageBytes: settings.maxImageBytes,
		singleSignOnName: getSingleSignOnName()
	};
	return { user: locals.user, siteSettings };
};
