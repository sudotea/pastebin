import type { DatabaseSync } from 'node:sqlite';
import type { SessionRepository } from '../types.ts';
import { toOptionalDate, toUserRecord, type UserRow } from './sqliteRows.ts';

interface SessionRow {
	token_hash: string;
	user_id: string;
	user_agent: string | null;
	ip_address: string | null;
	expires_at: number;
	created_at: number;
	last_seen_at: number | null;
}

export function createSqliteSessionRepository(database: DatabaseSync): SessionRepository {
	const insertSession = database.prepare(`
		INSERT INTO sessions (token_hash, user_id, user_agent, ip_address, expires_at, created_at,
			last_seen_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`);
	const selectForUser = database.prepare(
		'SELECT * FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY last_seen_at DESC'
	);
	const touchSession = database.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?');
	const deleteOneForUser = database.prepare(
		'DELETE FROM sessions WHERE user_id = ? AND token_hash = ?'
	);
	const selectWithUser = database.prepare(`
		SELECT sessions.expires_at AS session_expires_at,
			COALESCE(sessions.last_seen_at, sessions.created_at) AS session_last_seen_at, users.*
		FROM sessions JOIN users ON users.id = sessions.user_id
		WHERE sessions.token_hash = ?
	`);
	const updateExpiry = database.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?');
	const deleteByTokenHash = database.prepare('DELETE FROM sessions WHERE token_hash = ?');
	const deleteForUser = database.prepare('DELETE FROM sessions WHERE user_id = ?');
	const deleteForUserExcept = database.prepare(
		'DELETE FROM sessions WHERE user_id = ? AND token_hash != ?'
	);
	const deleteAll = database.prepare('DELETE FROM sessions');
	const deleteAllExcept = database.prepare('DELETE FROM sessions WHERE token_hash != ?');
	const deleteExpired = database.prepare('DELETE FROM sessions WHERE expires_at <= ?');
	const countActive = database.prepare('SELECT COUNT(*) AS total FROM sessions WHERE expires_at > ?');

	return {
		async insert(session) {
			insertSession.run(
				session.tokenHash,
				session.userId,
				session.userAgent,
				session.ipAddress,
				session.expiresAt.getTime(),
				session.createdAt.getTime(),
				session.lastSeenAt.getTime()
			);
		},

		async findWithUser(tokenHash) {
			const row = selectWithUser.get(tokenHash) as
				| (UserRow & { session_expires_at: number; session_last_seen_at: number })
				| undefined;
			if (!row) return null;
			return {
				expiresAt: new Date(row.session_expires_at),
				lastSeenAt: new Date(row.session_last_seen_at),
				user: toUserRecord(row)
			};
		},

		async listForUser(userId) {
			const rows = selectForUser.all(userId, Date.now()) as SessionRow[];
			return rows.map((row) => ({
				tokenHash: row.token_hash,
				userId: row.user_id,
				userAgent: row.user_agent,
				ipAddress: row.ip_address,
				expiresAt: new Date(row.expires_at),
				createdAt: new Date(row.created_at),
				lastSeenAt: toOptionalDate(row.last_seen_at) ?? new Date(row.created_at)
			}));
		},

		async touch(tokenHash, lastSeenAt) {
			touchSession.run(lastSeenAt.getTime(), tokenHash);
		},

		async deleteOneForUser(userId, tokenHash) {
			return Number(deleteOneForUser.run(userId, tokenHash).changes) === 1;
		},

		async updateExpiry(tokenHash, expiresAt) {
			updateExpiry.run(expiresAt.getTime(), tokenHash);
		},

		async deleteByTokenHash(tokenHash) {
			deleteByTokenHash.run(tokenHash);
		},

		async deleteForUser(userId, keptTokenHash) {
			if (keptTokenHash) deleteForUserExcept.run(userId, keptTokenHash);
			else deleteForUser.run(userId);
		},

		async deleteAll(keptTokenHash) {
			const result = keptTokenHash ? deleteAllExcept.run(keptTokenHash) : deleteAll.run();
			return Number(result.changes);
		},

		async deleteExpired() {
			deleteExpired.run(Date.now());
		},

		async countActive() {
			const { total } = countActive.get(Date.now()) as { total: number };
			return total;
		}
	};
}
