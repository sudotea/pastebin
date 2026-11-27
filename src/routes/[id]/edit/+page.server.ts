import { error, fail, redirect } from '@sveltejs/kit';
import { parseBinSettings, readBinSettingsForm } from '#lib/server/binSettings.ts';
import { toBinDetails } from '#lib/server/binViewing.ts';
import { findBinRecord, updateBin } from '#lib/server/bins.ts';
import { requireUser } from '#lib/server/guards.ts';
import { getSettings } from '#lib/server/settings.ts';
import { parseBinForm } from '#lib/server/validation.ts';
import type { Actions, PageServerLoad } from './$types';

async function findOwnBin(binId: string, userId: string) {
	const bin = await findBinRecord(binId);
	if (!bin || bin.ownerId !== userId) error(404, 'Bin not found');
	return bin;
}

export const load: PageServerLoad = async (event) => {
	const user = requireUser(event);
	const bin = await findOwnBin(event.params.id, user.id);
	return { bin: toBinDetails(bin, user) };
};

export const actions = {
	default: async (event) => {
		const user = requireUser(event);
		const existingBin = await findOwnBin(event.params.id, user.id);
		const { maxImageBytes } = await getSettings();

		const formData = await event.request.formData();
		const parsedBin = await parseBinForm(formData, maxImageBytes, false);
		if (!parsedBin.ok) return fail(400, { errorMessage: parsedBin.message });

		const settings = parseBinSettings(readBinSettingsForm(formData), {
			isSignedIn: true,
			isImage: parsedBin.value.language === 'img',
			isEditing: true,
			hasExistingPassword: existingBin.passwordHash !== null
		});
		if (!settings.ok) return fail(400, { errorMessage: settings.message });

		const result = await updateBin(event.params.id, user.id, parsedBin.value, settings.value);
		if (!result.ok) return fail(400, { errorMessage: result.message });

		redirect(303, `/${event.params.id}`);
	}
} satisfies Actions;
