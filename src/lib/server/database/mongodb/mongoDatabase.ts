import { MongoClient, type Db } from 'mongodb';
import { MONGODB_DATABASE, MONGODB_URI } from '$app/env/private';
import type { Database } from '../types.ts';
import { createMongoBinRepository } from './mongoBins.ts';
import { createMongoApiKeyRepository } from './mongoApiKeys.ts';
import { createMongoPasswordResetRepository } from './mongoPasswordResets.ts';
import type {
	ApiKeyDocument,
	BinDocument,
	CounterDocument,
	PasswordResetDocument,
	SessionDocument,
	SettingsDocument,
	UserDocument
} from './mongoDocuments.ts';
import { createMongoSessionRepository } from './mongoSessions.ts';
import { createMongoCounterRepository, createMongoSettingsRepository } from './mongoSettings.ts';
import { createMongoUserRepository } from './mongoUsers.ts';

async function createIndexes(database: Db) {
	await Promise.all([
		database.collection('bins').createIndex({ publicId: 1 }, { unique: true }),
		database.collection('bins').createIndex({ ownerId: 1, createdAt: -1 }),
		database.collection('bins').createIndex({ createdAt: -1 }),
		database.collection('bins').createIndex({ expiresAt: 1 }, { sparse: true }),
		database.collection('bins').createIndex({ sizeBytes: -1 }),
		database.collection('apiKeys').createIndex({ keyHash: 1 }, { unique: true }),
		database.collection('apiKeys').createIndex({ userId: 1 }),
		database.collection('passwordResets').createIndex({ tokenHash: 1 }, { unique: true }),
		database.collection('passwordResets').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
		database.collection('users').createIndex({ email: 1 }, { unique: true }),
		database
			.collection('users')
			.createIndex(
				{ singleSignOnId: 1 },
				{ unique: true, partialFilterExpression: { singleSignOnId: { $type: 'string' } } }
			),
		database.collection('sessions').createIndex({ tokenHash: 1 }, { unique: true }),
		database.collection('sessions').createIndex({ userId: 1 }),
		database.collection('sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })
	]);
}

export async function openMongoDatabase(): Promise<Database> {
	if (!MONGODB_URI) throw new Error('MONGODB_URI is not set');
	const client = new MongoClient(MONGODB_URI, { maxPoolSize: 20 });
	await client.connect();
	const database = client.db(MONGODB_DATABASE);
	await createIndexes(database);

	return {
		driverName: 'MongoDB',
		bins: createMongoBinRepository(database.collection<BinDocument>('bins')),
		users: createMongoUserRepository(database.collection<UserDocument>('users')),
		sessions: createMongoSessionRepository(database.collection<SessionDocument>('sessions')),
		settings: createMongoSettingsRepository(database.collection<SettingsDocument>('settings')),
		counters: createMongoCounterRepository(database.collection<CounterDocument>('counters')),
		apiKeys: createMongoApiKeyRepository(database.collection<ApiKeyDocument>('apiKeys')),
		passwordResets: createMongoPasswordResetRepository(
			database.collection<PasswordResetDocument>('passwordResets')
		),
		async ping() {
			const startedAt = performance.now();
			await client.db('admin').command({ ping: 1 });
			return performance.now() - startedAt;
		}
	};
}
