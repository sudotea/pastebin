import type { Cookies } from '@sveltejs/kit';
import type { LoginFlow } from './openIdConnect.ts';

const flowCookieName = 'oidc_flow';
const flowCookieOptions = { path: '/auth/oidc', httpOnly: true, sameSite: 'lax' } as const;

export function saveLoginFlow(cookies: Cookies, flow: LoginFlow) {
	const encodedFlow = Buffer.from(JSON.stringify(flow)).toString('base64url');
	cookies.set(flowCookieName, encodedFlow, { ...flowCookieOptions, maxAge: 600 });
}

export function takeLoginFlow(cookies: Cookies): LoginFlow | null {
	const encodedFlow = cookies.get(flowCookieName);
	cookies.delete(flowCookieName, flowCookieOptions);
	if (!encodedFlow) return null;

	try {
		const flow = JSON.parse(Buffer.from(encodedFlow, 'base64url').toString('utf8'));
		const isValid =
			typeof flow?.state === 'string' &&
			typeof flow?.nonce === 'string' &&
			typeof flow?.codeVerifier === 'string';
		return isValid ? flow : null;
	} catch {
		return null;
	}
}
