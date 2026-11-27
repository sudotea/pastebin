import type { DatabaseSync } from 'node:sqlite';
import type { PasswordResetRecord, PasswordResetRepository } from '../types.ts';

interface PasswordResetRow {
	token_hash: string;
	user_id: string;
	expires_at: number;
	created_at: number;
}

function toPasswordResetRecord(row: PasswordResetRow): PasswordResetRecord {
	return {
		tokenHash: row.token_hash,
		userId: row.user_id,
		expiresAt: new Date(row.expires_at),
		createdAt: new Date(row.created_at)
	};
}

export function createSqlitePasswordResetRepository(database: DatabaseSync): PasswordResetRepository {
	const insertReset = database.prepare(
		'INSERT INTO password_resets (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
	);
	const selectValid = database.prepare(
		'SELECT * FROM password_resets WHERE token_hash = ? AND expires_at > ?'
	);
	const deleteByHash = database.prepare('DELETE FROM password_resets WHERE token_hash = ?');
	const deleteForUser = database.prepare('DELETE FROM password_resets WHERE user_id = ?');
	const deleteExpired = database.prepare('DELETE FROM password_resets WHERE expires_at <= ?');

	function findValid(tokenHash: string, now: Date): PasswordResetRecord | null {
		const row = selectValid.get(tokenHash, now.getTime()) as PasswordResetRow | undefined;
		return row ? toPasswordResetRecord(row) : null;
	}

	return {
		async insert(reset) {
			insertReset.run(reset.tokenHash, reset.userId, reset.expiresAt.getTime(), reset.createdAt.getTime());
		},

		async findValid(tokenHash, now) {
			return findValid(tokenHash, now);
		},

		async consume(tokenHash, now) {
			const reset = findValid(tokenHash, now);
			if (!reset) return null;
			return Number(deleteByHash.run(tokenHash).changes) === 1 ? reset : null;
		},

		async deleteForUser(userId) {
			deleteForUser.run(userId);
		},

		async deleteExpired(now) {
			deleteExpired.run(now.getTime());
		}
	};
}
