import type { DatabaseSync } from 'node:sqlite';
import type { ApiKeyRecord, ApiKeyRepository } from '../types.ts';
import { toOptionalDate, toUserRecord, type UserRow } from './sqliteRows.ts';

interface ApiKeyRow {
	id: string;
	user_id: string;
	name: string;
	key_hash: string;
	key_prefix: string;
	created_at: number;
	last_used_at: number | null;
}

function toApiKeyRecord(row: ApiKeyRow): ApiKeyRecord {
	return {
		id: row.id,
		userId: row.user_id,
		name: row.name,
		keyHash: row.key_hash,
		keyPrefix: row.key_prefix,
		createdAt: new Date(row.created_at),
		lastUsedAt: toOptionalDate(row.last_used_at)
	};
}

export function createSqliteApiKeyRepository(database: DatabaseSync): ApiKeyRepository {
	const insertKey = database.prepare(`
		INSERT INTO api_keys (id, user_id, name, key_hash, key_prefix, created_at, last_used_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`);
	const selectByUser = database.prepare(
		'SELECT * FROM api_keys WHERE user_id = ? ORDER BY created_at DESC'
	);
	const selectWithUser = database.prepare(`
		SELECT api_keys.id AS key_id, api_keys.user_id AS key_user_id, api_keys.name AS key_name,
			api_keys.key_hash, api_keys.key_prefix, api_keys.created_at AS key_created_at,
			api_keys.last_used_at, users.*
		FROM api_keys JOIN users ON users.id = api_keys.user_id
		WHERE api_keys.key_hash = ?
	`);
	const countByUser = database.prepare('SELECT COUNT(*) AS total FROM api_keys WHERE user_id = ?');
	const markUsed = database.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?');
	const deleteKey = database.prepare('DELETE FROM api_keys WHERE id = ? AND user_id = ?');
	const deleteForUser = database.prepare('DELETE FROM api_keys WHERE user_id = ?');

	return {
		async insert(apiKey) {
			insertKey.run(
				apiKey.id,
				apiKey.userId,
				apiKey.name,
				apiKey.keyHash,
				apiKey.keyPrefix,
				apiKey.createdAt.getTime(),
				apiKey.lastUsedAt?.getTime() ?? null
			);
		},

		async listByUser(userId) {
			const rows = selectByUser.all(userId) as ApiKeyRow[];
			return rows.map(toApiKeyRecord);
		},

		async findWithUserByHash(keyHash) {
			const row = selectWithUser.get(keyHash) as
				| (UserRow & {
						key_id: string;
						key_user_id: string;
						key_name: string;
						key_hash: string;
						key_prefix: string;
						key_created_at: number;
						last_used_at: number | null;
				  })
				| undefined;
			if (!row) return null;
			return {
				apiKey: toApiKeyRecord({
					id: row.key_id,
					user_id: row.key_user_id,
					name: row.key_name,
					key_hash: row.key_hash,
					key_prefix: row.key_prefix,
					created_at: row.key_created_at,
					last_used_at: row.last_used_at
				}),
				user: toUserRecord(row)
			};
		},

		async countByUser(userId) {
			const { total } = countByUser.get(userId) as { total: number };
			return total;
		},

		async markUsed(id, usedAt) {
			markUsed.run(usedAt.getTime(), id);
		},

		async delete(id, userId) {
			return Number(deleteKey.run(id, userId).changes) === 1;
		},

		async deleteForUser(userId) {
			deleteForUser.run(userId);
		}
	};
}
