import { error, fail, redirect, type RequestEvent } from '@sveltejs/kit';
import { rememberBinKey } from './binAccess.ts';
import { createBin } from './bins.ts';
import { parseBinSettings, readBinSettingsForm } from './binSettings.ts';
import { binCreationLimiter } from './rateLimit.ts';
import { getSettings } from './settings.ts';
import { parseBinForm } from './validation.ts';
import type { SessionUser } from '#lib/types.ts';

type GuardEvent = Pick<RequestEvent, 'locals' | 'url'>;

export function requireUser(event: GuardEvent): SessionUser {
	if (!event.locals.user) {
		const returnPath = event.url.pathname + event.url.search;
		redirect(303, `/login?redirectTo=${encodeURIComponent(returnPath)}`);
	}
	return event.locals.user;
}

export function requireAdmin(event: GuardEvent): SessionUser {
	const user = requireUser(event);
	if (user.role !== 'admin') error(404, 'Not found');
	return user;
}

export function enforceCreationLimit(event: Pick<RequestEvent, 'getClientAddress'>) {
	if (!binCreationLimiter(event.getClientAddress())) {
		error(429, 'You are creating bins too quickly. Try again in a minute.');
	}
}

export function safeRedirectPath(value: string | null): string {
	if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
	return value;
}

export async function createBinFromForm(event: RequestEvent) {
	enforceCreationLimit(event);

	const { maxImageBytes } = await getSettings();
	const formData = await event.request.formData();
	const parsedBin = await parseBinForm(formData, maxImageBytes);
	if (!parsedBin.ok) return fail(400, { errorMessage: parsedBin.message });

	const settings = parseBinSettings(readBinSettingsForm(formData), {
		isSignedIn: event.locals.user !== null,
		isImage: parsedBin.value.language === 'img',
		isEditing: false,
		hasExistingPassword: false
	});
	if (!settings.ok) return fail(400, { errorMessage: settings.message });

	const created = await createBin(parsedBin.value, event.locals.user?.id ?? null, settings.value);
	if (!created.ok) return fail(507, { errorMessage: created.message });

	if (created.value.binKey) rememberBinKey(event.cookies, created.value.id, created.value.binKey);
	redirect(303, `/${created.value.id}?created=1`);
}
