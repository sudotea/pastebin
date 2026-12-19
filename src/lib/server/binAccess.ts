import type { Cookies } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import {
	binKeyFromText,
	binKeyToText,
	decryptText,
	deriveBinKey,
	isEncryptedContent,
	type BinKey
} from './binEncryption.ts';
import type { BinRecord } from './database/index.ts';
import { verifyPassword } from './passwords.ts';
import { hashToken } from './randomId.ts';
import type { SessionUser } from '#lib/types.ts';

export type BinAccess = 'granted' | 'needs-password' | 'denied';

export interface AccessResult {
	access: BinAccess;
	bin: BinRecord;
	binKey: BinKey | null;
}

const accessCookieLifetimeSeconds = 12 * 60 * 60;

function accessCookieName(binId: string): string {
	return `bin_access_${binId}`;
}

async function legacyAccessToken(bin: BinRecord): Promise<string> {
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

export function isEncryptedBin(bin: BinRecord): boolean {
	return bin.visibility === 'password' && isEncryptedContent(bin.content);
}

export function openBin(bin: BinRecord, binKey: BinKey | null): BinRecord | null {
	if (!isEncryptedBin(bin)) return bin;
	const content = binKey ? decryptText(bin.content, binKey) : null;
	return content === null ? null : { ...bin, content };
}

interface AccessRequest {
	viewer: SessionUser | null;
	cookies?: Cookies;
	password?: string | null;
}

async function findBinKey(bin: BinRecord, request: AccessRequest): Promise<BinKey | null> {
	if (request.password) return deriveBinKey(bin.content, request.password);
	const cookieValue = request.cookies?.get(accessCookieName(bin.publicId));
	return cookieValue ? binKeyFromText(cookieValue) : null;
}

async function checkEncryptedAccess(bin: BinRecord, request: AccessRequest): Promise<AccessResult> {
	const binKey = await findBinKey(bin, request);
	const openedBin = openBin(bin, binKey);
	if (!openedBin) return { access: 'needs-password', bin, binKey: null };
	return { access: 'granted', bin: openedBin, binKey };
}

async function checkLegacyAccess(bin: BinRecord, request: AccessRequest): Promise<AccessResult> {
	const granted: AccessResult = { access: 'granted', bin, binKey: null };
	if (canManageBin(bin, request.viewer)) return granted;
	if (request.password && bin.passwordHash && (await verifyPassword(request.password, bin.passwordHash))) {
		return granted;
	}
	const cookieToken = request.cookies?.get(accessCookieName(bin.publicId));
	if (cookieToken && isSameText(cookieToken, await legacyAccessToken(bin))) return granted;
	return { access: 'needs-password', bin, binKey: null };
}

export async function checkBinAccess(bin: BinRecord, request: AccessRequest): Promise<AccessResult> {
	if (bin.visibility === 'private') {
		return { access: canManageBin(bin, request.viewer) ? 'granted' : 'denied', bin, binKey: null };
	}
	if (bin.visibility === 'link') return { access: 'granted', bin, binKey: null };
	if (isEncryptedBin(bin)) return checkEncryptedAccess(bin, request);
	return checkLegacyAccess(bin, request);
}

function setAccessCookie(cookies: Cookies, binId: string, cookieValue: string): void {
	cookies.set(accessCookieName(binId), cookieValue, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		maxAge: accessCookieLifetimeSeconds
	});
}

export function rememberBinKey(cookies: Cookies, binId: string, binKey: BinKey): void {
	setAccessCookie(cookies, binId, binKeyToText(binKey));
}

export async function grantAccessCookie(cookies: Cookies, result: AccessResult): Promise<void> {
	if (result.binKey) rememberBinKey(cookies, result.bin.publicId, result.binKey);
	else setAccessCookie(cookies, result.bin.publicId, await legacyAccessToken(result.bin));
}

export function readPasswordHeader(request: Request): string | null {
	return request.headers.get('x-bin-password');
}
