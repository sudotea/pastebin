import type { Cookies } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import type { BinRecord } from './database/index.ts';
import { verifyPassword } from './passwords.ts';
import { hashToken } from './randomId.ts';
import type { SessionUser } from '#lib/types.ts';

export type BinAccess = 'granted' | 'needs-password' | 'denied';

const accessCookieLifetimeSeconds = 12 * 60 * 60;

function accessCookieName(binId: string): string {
	return `bin_access_${binId}`;
}

async function accessToken(bin: BinRecord): Promise<string> {
	return hashToken(`${bin.publicId}:${bin.passwordHash ?? ''}`);
}

function isSameText(first: string, second: string): boolean {
	const firstBytes = Buffer.from(first);
	const secondBytes = Buffer.from(second);
	return firstBytes.length === secondBytes.length && timingSafeEqual(firstBytes, secondBytes);
}

export function isBinOwner(bin: BinRecord, viewer: SessionUser | null): boolean {
	return viewer !== null && bin.ownerId === viewer.id;
}

export function canManageBin(bin: BinRecord, viewer: SessionUser | null): boolean {
	return isBinOwner(bin, viewer) || viewer?.role === 'admin';
}

interface AccessRequest {
	viewer: SessionUser | null;
	cookies?: Cookies;
	password?: string | null;
}

export async function checkBinAccess(bin: BinRecord, request: AccessRequest): Promise<BinAccess> {
	if (canManageBin(bin, request.viewer)) return 'granted';
	if (bin.visibility === 'private') return 'denied';
	if (bin.visibility === 'link') return 'granted';

	if (request.password && bin.passwordHash && (await verifyPassword(request.password, bin.passwordHash))) {
		return 'granted';
	}
	const cookieToken = request.cookies?.get(accessCookieName(bin.publicId));
	if (cookieToken && isSameText(cookieToken, await accessToken(bin))) return 'granted';
	return 'needs-password';
}

export async function grantAccessCookie(cookies: Cookies, bin: BinRecord): Promise<void> {
	cookies.set(accessCookieName(bin.publicId), await accessToken(bin), {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: accessCookieLifetimeSeconds
	});
}

export function readPasswordHeader(request: Request): string | null {
	return request.headers.get('x-bin-password');
}
