import { fail } from '@sveltejs/kit';
import { removeOrphanedImages } from '#lib/server/adminBins.ts';
import { removeExpiredBins } from '#lib/server/binRemoval.ts';
import { requireAdmin } from '#lib/server/guards.ts';
import { pingStorage } from '#lib/server/objectStorage.ts';
import { deleteAllSessionsExcept } from '#lib/server/sessions.ts';
import type { Actions } from './$types';

function describeError(error: unknown): string {
	return error instanceof Error ? error.message : 'Unknown error';
}

export const actions = {
	removeOrphanedImages: async (event) => {
		requireAdmin(event);
		try {
			const removedCount = await removeOrphanedImages();
			return { successMessage: `Removed ${removedCount} unused images from storage.` };
		} catch (error) {
			return fail(502, { errorMessage: `Cleanup failed: ${describeError(error)}` });
		}
	},

	testStorage: async (event) => {
		requireAdmin(event);
		try {
			const latencyMs = await pingStorage();
			return { successMessage: `Image storage is reachable (${latencyMs.toFixed(1)} ms).` };
		} catch (error) {
			return fail(502, { errorMessage: `Image storage is not reachable: ${describeError(error)}` });
		}
	},

	removeExpiredBins: async (event) => {
		requireAdmin(event);
		const removedCount = await removeExpiredBins();
		return { successMessage: `Removed ${removedCount} expired bins.` };
	},

	signOutEveryone: async (event) => {
		requireAdmin(event);
		const removedCount = await deleteAllSessionsExcept(event.cookies);
		return { successMessage: `Signed out ${removedCount} sessions. Your session was kept.` };
	}
} satisfies Actions;
