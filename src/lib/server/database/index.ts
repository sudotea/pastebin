import { DATABASE_DRIVER } from '$app/env/private';
import type { Database } from './types.ts';

const globalCache = globalThis as typeof globalThis & {
	pastebinDatabase?: Promise<Database>;
};

async function openDatabase(): Promise<Database> {
	if (DATABASE_DRIVER === 'mongodb') {
		const { openMongoDatabase } = await import('./mongodb/mongoDatabase.ts');
		return openMongoDatabase();
	}
	const { openSqliteDatabase } = await import('./sqlite/sqliteDatabase.ts');
	return openSqliteDatabase();
}

export function getDatabase(): Promise<Database> {
	globalCache.pastebinDatabase ??= openDatabase().catch((error) => {
		globalCache.pastebinDatabase = undefined;
		throw error;
	});
	return globalCache.pastebinDatabase;
}

export type * from './types.ts';
