import { error, redirect } from '@sveltejs/kit';
import { setFlashMessage } from '#lib/server/flashMessage.ts';
import { saveLoginFlow } from '#lib/server/loginFlowCookie.ts';
import {
	createLoginFlow,
	getAuthorizationUrl,
	isSingleSignOnEnabled
} from '#lib/server/openIdConnect.ts';
import { loginLimiter } from '#lib/server/rateLimit.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies, url, getClientAddress }) => {
	if (!isSingleSignOnEnabled()) error(404, 'Single sign-on is not configured');
	if (!loginLimiter(getClientAddress())) error(429, 'Too many sign in attempts. Try again soon.');

	const flow = createLoginFlow();
	let authorizationUrl: string;
	try {
		authorizationUrl = await getAuthorizationUrl(url.origin, flow);
	} catch (providerError) {
		console.error(providerError);
		setFlashMessage(cookies, 'The single sign-on provider could not be reached.');
		redirect(303, '/login');
	}

	saveLoginFlow(cookies, flow);
	return new Response(null, { status: 302, headers: { location: authorizationUrl } });
};
