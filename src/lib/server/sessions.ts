import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { getDatabase, type UserRecord } from './database/index.ts';
import { createSecretToken, hashToken } from './randomId.ts';
import type { SessionUser } from '#lib/types.ts';

export const sessionCookieName = 'session';
const sessionLifetimeMs = 30 * 24 * 60 * 60 * 1000;
const sessionRefreshThresholdMs = 15 * 24 * 60 * 60 * 1000;
const lastSeenUpdateMs = 5 * 60 * 1000;
const maxUserAgentLength = 300;

type SessionContext = Pick<RequestEvent, 'cookies' | 'request' | 'getClientAddress'>;

const sessionCookieOptions = {
	path: '/',
	httpOnly: true,
	sameSite: 'lax'
} as const;

function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date) {
	cookies.set(sessionCookieName, token, { ...sessionCookieOptions, expires: expiresAt });
}

async function readTokenHash(cookies: Cookies): Promise<string | null> {
	const token = cookies.get(sessionCookieName);
	return token ? hashToken(token) : null;
}

export function toSessionUser(user: UserRecord): SessionUser {
	return {
		id: user.id,
		email: user.email,
		name: user.name,
		role: user.role,
		mustChangePassword: user.mustChangePassword
	};
}

function readClientAddress(context: SessionContext): string | null {
	try {
		return context.getClientAddress();
	} catch {
		return null;
	}
}

export async function createSession(context: SessionContext, userId: string): Promise<void> {
	const { sessions } = await getDatabase();
	const token = createSecretToken();
	const now = new Date();
	const expiresAt = new Date(now.getTime() + sessionLifetimeMs);

	await sessions.insert({
		tokenHash: await hashToken(token),
		userId,
		userAgent: context.request.headers.get('user-agent')?.slice(0, maxUserAgentLength) ?? null,
		ipAddress: readClientAddress(context),
		expiresAt,
		createdAt: now,
		lastSeenAt: now
	});
	setSessionCookie(context.cookies, token, expiresAt);
}

export async function getSessionUser(cookies: Cookies): Promise<SessionUser | null> {
	const token = cookies.get(sessionCookieName);
	if (!token) return null;

	const { sessions } = await getDatabase();
	const tokenHash = await hashToken(token);
	const session = await sessions.findWithUser(tokenHash);

	if (!session || session.user.disabled || session.expiresAt.getTime() <= Date.now()) {
		cookies.delete(sessionCookieName, sessionCookieOptions);
		return null;
	}

	if (Date.now() - session.lastSeenAt.getTime() > lastSeenUpdateMs) {
		await sessions.touch(tokenHash, new Date());
	}

	if (session.expiresAt.getTime() - Date.now() < sessionRefreshThresholdMs) {
		const expiresAt = new Date(Date.now() + sessionLifetimeMs);
		await sessions.updateExpiry(tokenHash, expiresAt);
		setSessionCookie(cookies, token, expiresAt);
	}

	return toSessionUser(session.user);
}

export async function deleteSession(cookies: Cookies): Promise<void> {
	const tokenHash = await readTokenHash(cookies);
	cookies.delete(sessionCookieName, sessionCookieOptions);
	if (!tokenHash) return;

	const { sessions } = await getDatabase();
	await sessions.deleteByTokenHash(tokenHash);
}

export async function deleteSessionsForUser(userId: string, keptCookies?: Cookies) {
	const { sessions } = await getDatabase();
	const keptTokenHash = keptCookies ? await readTokenHash(keptCookies) : null;
	await sessions.deleteForUser(userId, keptTokenHash);
}

export async function deleteAllSessionsExcept(keptCookies: Cookies): Promise<number> {
	const { sessions } = await getDatabase();
	return sessions.deleteAll(await readTokenHash(keptCookies));
}

export async function countActiveSessions(): Promise<number> {
	const { sessions } = await getDatabase();
	return sessions.countActive();
}

export async function listSessionsForUser(userId: string, currentCookies?: Cookies) {
	const { sessions } = await getDatabase();
	const currentTokenHash = currentCookies ? await readTokenHash(currentCookies) : null;
	const userSessions = await sessions.listForUser(userId);
	return userSessions.map((session) => ({
		id: session.tokenHash,
		userAgent: session.userAgent,
		ipAddress: session.ipAddress,
		createdAt: session.createdAt.toISOString(),
		lastSeenAt: session.lastSeenAt.toISOString(),
		isCurrent: session.tokenHash === currentTokenHash
	}));
}

export async function deleteSessionForUser(userId: string, sessionId: string): Promise<boolean> {
	if (!/^[a-f0-9]{64}$/.test(sessionId)) return false;
	const { sessions } = await getDatabase();
	return sessions.deleteOneForUser(userId, sessionId);
}
