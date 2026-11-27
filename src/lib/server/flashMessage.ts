import type { Cookies } from '@sveltejs/kit';

export type FlashKind = 'error' | 'success';

export interface FlashMessage {
	kind: FlashKind;
	text: string;
}

const flashCookieName = 'flash_message';
const maxMessageLength = 200;

export function setFlashMessage(cookies: Cookies, text: string, kind: FlashKind = 'error') {
	cookies.set(flashCookieName, JSON.stringify({ kind, text: text.slice(0, maxMessageLength) }), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: 60
	});
}

export function takeFlashMessage(cookies: Cookies): FlashMessage | null {
	const storedValue = cookies.get(flashCookieName);
	if (!storedValue) return null;
	cookies.delete(flashCookieName, { path: '/' });
	try {
		const parsed = JSON.parse(storedValue) as Partial<FlashMessage>;
		if (typeof parsed.text !== 'string') return null;
		return {
			kind: parsed.kind === 'success' ? 'success' : 'error',
			text: parsed.text.slice(0, maxMessageLength)
		};
	} catch {
		return null;
	}
}
