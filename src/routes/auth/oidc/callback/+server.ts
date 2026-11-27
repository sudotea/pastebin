import { redirect, type Cookies } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import { setFlashMessage } from '#lib/server/flashMessage.ts';
import { takeLoginFlow } from '#lib/server/loginFlowCookie.ts';
import {
	completeLogin,
	SingleSignOnError,
	type SingleSignOnIdentity
} from '#lib/server/openIdConnect.ts';
import { createSession } from '#lib/server/sessions.ts';
import { findOrCreateSingleSignOnUser } from '#lib/server/users.ts';
import type { RequestHandler } from './$types';

function isSameText(first: string, second: string): boolean {
	const firstBytes = Buffer.from(first);
	const secondBytes = Buffer.from(second);
	return firstBytes.length === secondBytes.length && timingSafeEqual(firstBytes, secondBytes);
}

function failLogin(cookies: Cookies, message: string): never {
	setFlashMessage(cookies, message);
	redirect(303, '/login');
}

export const GET: RequestHandler = async (event) => {
	const { cookies, url } = event;
	const flow = takeLoginFlow(cookies);
	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state') ?? '';

	if (url.searchParams.has('error')) {
		const providerError = url.searchParams.get('error');
		const providerErrorDescription = url.searchParams.get('error_description') ?? '';
		console.error(`Single sign-on error: ${providerError} ${providerErrorDescription}`);
		failLogin(cookies, 'Single sign-on was cancelled.');
	}
	if (!flow || !code || !isSameText(flow.state, state)) {
		failLogin(cookies, 'The sign in request expired. Please try again.');
	}

	let identity: SingleSignOnIdentity;
	try {
		identity = await completeLogin(url.origin, code, flow);
	} catch (loginError) {
		console.error(loginError);
		const message =
			loginError instanceof SingleSignOnError
				? loginError.message
				: 'Could not sign in with single sign-on. Please try again.';
		failLogin(cookies, message);
	}

	const result = await findOrCreateSingleSignOnUser(identity);
	if (!result.ok) failLogin(cookies, result.message);

	await createSession(event, result.user.id);
	redirect(303, '/');
};
