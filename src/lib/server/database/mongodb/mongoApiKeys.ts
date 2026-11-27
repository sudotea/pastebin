import type { Collection } from 'mongodb';
import type { ApiKeyRecord, ApiKeyRepository } from '../types.ts';
import { toObjectId, toUserRecord, type ApiKeyDocument, type UserDocument } from './mongoDocuments.ts';

function toApiKeyRecord(apiKey: ApiKeyDocument): ApiKeyRecord {
	return {
		id: apiKey._id,
		userId: apiKey.userId.toHexString(),
		name: apiKey.name,
		keyHash: apiKey.keyHash,
		keyPrefix: apiKey.keyPrefix,
		createdAt: apiKey.createdAt,
		lastUsedAt: apiKey.lastUsedAt
	};
}

export function createMongoApiKeyRepository(apiKeys: Collection<ApiKeyDocument>): ApiKeyRepository {
	return {
		async insert(apiKey) {
			const userId = toObjectId(apiKey.userId);
			if (!userId) throw new Error('Invalid user id for API key');
			const { id, ...fields } = apiKey;
			await apiKeys.insertOne({ ...fields, _id: id, userId });
		},

		async listByUser(userId) {
			const userObjectId = toObjectId(userId);
			if (!userObjectId) return [];
			const keys = await apiKeys.find({ userId: userObjectId }).sort({ createdAt: -1 }).toArray();
			return keys.map(toApiKeyRecord);
		},

		async findWithUserByHash(keyHash) {
			const [match] = await apiKeys
				.aggregate<ApiKeyDocument & { user: UserDocument[] }>([
					{ $match: { keyHash } },
					{ $limit: 1 },
					{ $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } }
				])
				.toArray();
			const user = match?.user[0];
			return match && user ? { apiKey: toApiKeyRecord(match), user: toUserRecord(user) } : null;
		},

		async countByUser(userId) {
			const userObjectId = toObjectId(userId);
			return userObjectId ? apiKeys.countDocuments({ userId: userObjectId }) : 0;
		},

		async markUsed(id, usedAt) {
			await apiKeys.updateOne({ _id: id }, { $set: { lastUsedAt: usedAt } });
		},

		async delete(id, userId) {
			const userObjectId = toObjectId(userId);
			if (!userObjectId) return false;
			const result = await apiKeys.deleteOne({ _id: id, userId: userObjectId });
			return result.deletedCount === 1;
		},

		async deleteForUser(userId) {
			const userObjectId = toObjectId(userId);
			if (userObjectId) await apiKeys.deleteMany({ userId: userObjectId });
		}
	};
}
