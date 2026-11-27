import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SQLITE_PATH } from '$app/env/private';
import type { Database } from '../types.ts';
import { createSqliteApiKeyRepository } from './sqliteApiKeys.ts';
import { createSqliteBinRepository } from './sqliteBins.ts';
import { createSqlitePasswordResetRepository } from './sqlitePasswordResets.ts';
import { applyMigrations } from './sqliteSchema.ts';
import { createSqliteSessionRepository } from './sqliteSessions.ts';
import { createSqliteCounterRepository, createSqliteSettingsRepository } from './sqliteSettings.ts';
import { createSqliteUserRepository } from './sqliteUsers.ts';

const expiredSessionCleanupMs = 60 * 60 * 1000;

function openFile(filePath: string): DatabaseSync {
	const absolutePath = resolve(filePath);
	mkdirSync(dirname(absolutePath), { recursive: true });

	const database = new DatabaseSync(absolutePath);
	database.exec(`
		PRAGMA journal_mode = WAL;
		PRAGMA synchronous = NORMAL;
		PRAGMA busy_timeout = 5000;
		PRAGMA foreign_keys = ON;
	`);
	return database;
}

export async function openSqliteDatabase(): Promise<Database> {
	const database = openFile(SQLITE_PATH);
	applyMigrations(database);

	const sessions = createSqliteSessionRepository(database);
	const passwordResets = createSqlitePasswordResetRepository(database);
	const cleanupTimer = setInterval(() => {
		Promise.all([sessions.deleteExpired(), passwordResets.deleteExpired(new Date())]).catch((error) =>
			console.error('Expired record cleanup failed', error)
		);
	}, expiredSessionCleanupMs);
	cleanupTimer.unref();

	const pingStatement = database.prepare('SELECT 1');

	return {
		driverName: 'SQLite',
		bins: createSqliteBinRepository(database),
		users: createSqliteUserRepository(database),
		sessions,
		settings: createSqliteSettingsRepository(database),
		counters: createSqliteCounterRepository(database),
		apiKeys: createSqliteApiKeyRepository(database),
		passwordResets,
		async ping() {
			const startedAt = performance.now();
			pingStatement.get();
			return performance.now() - startedAt;
		}
	};
}
