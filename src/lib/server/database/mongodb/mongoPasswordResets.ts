import type { Collection } from 'mongodb';
import type { PasswordResetRecord, PasswordResetRepository } from '../types.ts';
import { toObjectId, type PasswordResetDocument } from './mongoDocuments.ts';

function toPasswordResetRecord(reset: PasswordResetDocument): PasswordResetRecord {
	return {
		tokenHash: reset.tokenHash,
		userId: reset.userId.toHexString(),
		expiresAt: reset.expiresAt,
		createdAt: reset.createdAt
	};
}

export function createMongoPasswordResetRepository(
	resets: Collection<PasswordResetDocument>
): PasswordResetRepository {
	return {
		async insert(reset) {
			const userId = toObjectId(reset.userId);
			if (!userId) throw new Error('Invalid user id for password reset');
			await resets.insertOne({ ...reset, userId });
		},

		async findValid(tokenHash, now) {
			const reset = await resets.findOne({ tokenHash, expiresAt: { $gt: now } });
			return reset ? toPasswordResetRecord(reset) : null;
		},

		async consume(tokenHash, now) {
			const reset = await resets.findOneAndDelete({ tokenHash, expiresAt: { $gt: now } });
			return reset ? toPasswordResetRecord(reset) : null;
		},

		async deleteForUser(userId) {
			const userObjectId = toObjectId(userId);
			if (userObjectId) await resets.deleteMany({ userId: userObjectId });
		},

		async deleteExpired(now) {
			await resets.deleteMany({ expiresAt: { $lte: now } });
		}
	};
}
