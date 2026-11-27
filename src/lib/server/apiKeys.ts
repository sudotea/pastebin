import { error } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { getDatabase } from './database/index.ts';
import { createSecretToken, hashToken } from './randomId.ts';
import { toSessionUser } from './sessions.ts';
import type { ValidationResult } from './validation.ts';
import type { ApiKeySummary, SessionUser } from '#lib/types.ts';

const keyPrefix = 'tb_';
const visiblePrefixLength = 10;
const maxKeysPerUser = 10;
const maxKeyNameLength = 60;

export async function listApiKeys(userId: string): Promise<ApiKeySummary[]> {
	const { apiKeys } = await getDatabase();
	const keys = await apiKeys.listByUser(userId);
	return keys.map((apiKey) => ({
		id: apiKey.id,
		name: apiKey.name,
		keyPrefix: apiKey.keyPrefix,
		createdAt: apiKey.createdAt.toISOString(),
		lastUsedAt: apiKey.lastUsedAt?.toISOString() ?? null
	}));
}

export async function createApiKey(userId: string, name: string): Promise<ValidationResult<string>> {
	const { apiKeys } = await getDatabase();
	if ((await apiKeys.countByUser(userId)) >= maxKeysPerUser) {
		return { ok: false, message: `You can have up to ${maxKeysPerUser} API keys.` };
	}

	const plainKey = `${keyPrefix}${createSecretToken()}`;
	await apiKeys.insert({
		id: randomUUID(),
		userId,
		name: name.trim().slice(0, maxKeyNameLength) || 'API key',
		keyHash: await hashToken(plainKey),
		keyPrefix: plainKey.slice(0, visiblePrefixLength),
		createdAt: new Date(),
		lastUsedAt: null
	});
	return { ok: true, value: plainKey };
}

export async function revokeApiKey(userId: string, keyId: string): Promise<boolean> {
	const { apiKeys } = await getDatabase();
	return apiKeys.delete(keyId, userId);
}

export async function revokeAllApiKeys(userId: string): Promise<void> {
	const { apiKeys } = await getDatabase();
	await apiKeys.deleteForUser(userId);
}

export async function authenticateApiKey(request: Request): Promise<SessionUser | null> {
	const authorization = request.headers.get('authorization') ?? '';
	const match = /^Bearer\s+(tb_[A-Za-z0-9_-]{20,100})$/.exec(authorization.trim());
	if (!match) return null;

	const { apiKeys } = await getDatabase();
	const found = await apiKeys.findWithUserByHash(await hashToken(match[1]));
	if (!found || found.user.disabled) return null;

	await apiKeys.markUsed(found.apiKey.id, new Date());
	return toSessionUser(found.user);
}

export async function resolveApiUser(request: Request): Promise<SessionUser | null> {
	if (!request.headers.has('authorization')) return null;
	const user = await authenticateApiKey(request);
	if (!user) error(401, 'The API key is invalid or has been revoked');
	return user;
}
