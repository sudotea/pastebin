import type { Collection } from 'mongodb';
import type { CounterRepository, SettingsRepository } from '../types.ts';
import { isDuplicateKeyError, type CounterDocument, type SettingsDocument } from './mongoDocuments.ts';

export function createMongoSettingsRepository(
	settings: Collection<SettingsDocument>
): SettingsRepository {
	return {
		async get() {
			return settings.findOne({ _id: 'site' }, { projection: { _id: 0 } });
		},

		async save(siteSettings) {
			await settings.updateOne({ _id: 'site' }, { $set: siteSettings }, { upsert: true });
		}
	};
}

export function createMongoCounterRepository(
	counters: Collection<CounterDocument>
): CounterRepository {
	return {
		async claim(id) {
			try {
				await counters.insertOne({ _id: id, value: 1 });
				return true;
			} catch (error) {
				if (isDuplicateKeyError(error)) return false;
				throw error;
			}
		},

		async release(id) {
			await counters.deleteOne({ _id: id });
		}
	};
}
