import type { Collection, Filter } from 'mongodb';
import type { SessionRepository } from '../types.ts';
import { toObjectId, toUserRecord, type SessionDocument, type UserDocument } from './mongoDocuments.ts';

export function createMongoSessionRepository(
	sessions: Collection<SessionDocument>
): SessionRepository {
	return {
		async insert(session) {
			const userId = toObjectId(session.userId);
			if (!userId) throw new Error('Invalid user id for session');
			await sessions.insertOne({ ...session, userId });
		},

		async findWithUser(tokenHash) {
			const [session] = await sessions
				.aggregate<{ expiresAt: Date; lastSeenAt?: Date; createdAt: Date; user: UserDocument[] }>([
					{ $match: { tokenHash } },
					{ $limit: 1 },
					{ $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'user' } },
					{ $project: { expiresAt: 1, lastSeenAt: 1, createdAt: 1, user: 1 } }
				])
				.toArray();
			const user = session?.user[0];
			if (!session || !user) return null;
			return {
				expiresAt: session.expiresAt,
				lastSeenAt: session.lastSeenAt ?? session.createdAt,
				user: toUserRecord(user)
			};
		},

		async listForUser(userId) {
			const userObjectId = toObjectId(userId);
			if (!userObjectId) return [];
			const userSessions = await sessions
				.find({ userId: userObjectId, expiresAt: { $gt: new Date() } })
				.sort({ lastSeenAt: -1 })
				.toArray();
			return userSessions.map((session) => ({
				tokenHash: session.tokenHash,
				userId,
				userAgent: session.userAgent ?? null,
				ipAddress: session.ipAddress ?? null,
				expiresAt: session.expiresAt,
				createdAt: session.createdAt,
				lastSeenAt: session.lastSeenAt ?? session.createdAt
			}));
		},

		async touch(tokenHash, lastSeenAt) {
			await sessions.updateOne({ tokenHash }, { $set: { lastSeenAt } });
		},

		async deleteOneForUser(userId, tokenHash) {
			const userObjectId = toObjectId(userId);
			if (!userObjectId) return false;
			const result = await sessions.deleteOne({ userId: userObjectId, tokenHash });
			return result.deletedCount === 1;
		},

		async updateExpiry(tokenHash, expiresAt) {
			await sessions.updateOne({ tokenHash }, { $set: { expiresAt } });
		},

		async deleteByTokenHash(tokenHash) {
			await sessions.deleteOne({ tokenHash });
		},

		async deleteForUser(userId, keptTokenHash) {
			const userObjectId = toObjectId(userId);
			if (!userObjectId) return;
			const filter: Filter<SessionDocument> = { userId: userObjectId };
			if (keptTokenHash) filter.tokenHash = { $ne: keptTokenHash };
			await sessions.deleteMany(filter);
		},

		async deleteAll(keptTokenHash) {
			const result = await sessions.deleteMany(
				keptTokenHash ? { tokenHash: { $ne: keptTokenHash } } : {}
			);
			return result.deletedCount;
		},

		async deleteExpired() {
			await sessions.deleteMany({ expiresAt: { $lte: new Date() } });
		},

		async countActive() {
			return sessions.countDocuments({ expiresAt: { $gt: new Date() } });
		}
	};
}
