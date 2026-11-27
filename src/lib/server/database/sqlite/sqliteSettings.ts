import type { DatabaseSync } from 'node:sqlite';
import type { CounterRepository, SettingsRepository } from '../types.ts';
import { isUniqueConstraintError } from './sqliteRows.ts';

export function createSqliteSettingsRepository(database: DatabaseSync): SettingsRepository {
	const selectSettings = database.prepare("SELECT data FROM settings WHERE id = 'site'");
	const upsertSettings = database.prepare(`
		INSERT INTO settings (id, data) VALUES ('site', ?)
		ON CONFLICT (id) DO UPDATE SET data = excluded.data
	`);

	return {
		async get() {
			const row = selectSettings.get() as { data: string } | undefined;
			return row ? JSON.parse(row.data) : null;
		},

		async save(siteSettings) {
			upsertSettings.run(JSON.stringify(siteSettings));
		}
	};
}

export function createSqliteCounterRepository(database: DatabaseSync): CounterRepository {
	const insertCounter = database.prepare('INSERT INTO counters (id, value) VALUES (?, ?)');
	const deleteCounter = database.prepare('DELETE FROM counters WHERE id = ?');

	return {
		async claim(id) {
			try {
				insertCounter.run(id, 1);
				return true;
			} catch (error) {
				if (isUniqueConstraintError(error)) return false;
				throw error;
			}
		},

		async release(id) {
			deleteCounter.run(id);
		}
	};
}
