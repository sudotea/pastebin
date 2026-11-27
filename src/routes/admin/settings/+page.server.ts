import { fail } from '@sveltejs/kit';
import { readString } from '#lib/server/accountValidation.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { getSettings, updateSettings } from '#lib/server/settings.ts';
import { getStorageUsage } from '#lib/server/storageQuota.ts';
import { hardMaxImageBytes } from '#lib/limits.ts';
import type { Actions, PageServerLoad } from './$types';

const bytesPerMegabyte = 1024 * 1024;
const bytesPerGigabyte = 1024 * bytesPerMegabyte;
const maxStorageGigabytes = 100_000;

function readPositiveNumber(formData: FormData, fieldName: string): number | null {
	const value = Number(readString(formData, fieldName));
	return Number.isFinite(value) && value > 0 ? value : null;
}

export const load: PageServerLoad = async (event) => {
	requireAdmin(event);
	const [settings, storage] = await Promise.all([getSettings(), getStorageUsage()]);
	return {
		settings,
		usedStorageBytes: storage.usedBytes,
		hardMaxImageMegabytes: hardMaxImageBytes / bytesPerMegabyte
	};
};

export const actions = {
	default: async (event) => {
		requireAdmin(event);
		const formData = await event.request.formData();

		const imageMegabytes = readPositiveNumber(formData, 'maxImageMegabytes');
		if (imageMegabytes === null || imageMegabytes * bytesPerMegabyte > hardMaxImageBytes) {
			return fail(400, {
				errorMessage: `The image limit must be between 0 and ${hardMaxImageBytes / bytesPerMegabyte} MB.`
			});
		}

		const storageGigabytes = readPositiveNumber(formData, 'maxStorageGigabytes');
		if (storageGigabytes === null || storageGigabytes > maxStorageGigabytes) {
			return fail(400, {
				errorMessage: `The storage limit must be between 0 and ${maxStorageGigabytes} GB.`
			});
		}

		await updateSettings({
			registrationEnabled: formData.get('registrationEnabled') === 'on',
			maxImageBytes: Math.round(imageMegabytes * bytesPerMegabyte),
			maxStorageBytes: Math.round(storageGigabytes * bytesPerGigabyte)
		});
		return { successMessage: 'Settings saved.' };
	}
} satisfies Actions;
