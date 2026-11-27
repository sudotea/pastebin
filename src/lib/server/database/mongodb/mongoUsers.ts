import { ObjectId, type Collection, type Filter } from 'mongodb';
import type { UserRepository } from '../types.ts';
import {
	containsPattern,
	isDuplicateKeyError,
	toObjectId,
	toUserRecord,
	type UserDocument
} from './mongoDocuments.ts';

export function createMongoUserRepository(users: Collection<UserDocument>): UserRepository {
	return {
		async insert(newUser) {
			const user: UserDocument = { _id: new ObjectId(), ...newUser };
			try {
				await users.insertOne(user);
				return { result: 'inserted', user: toUserRecord(user) };
			} catch (error) {
				if (isDuplicateKeyError(error)) return { result: 'duplicate', user: null };
				throw error;
			}
		},

		async findById(id) {
			const userId = toObjectId(id);
			const user = userId ? await users.findOne({ _id: userId }) : null;
			return user ? toUserRecord(user) : null;
		},

		async findByEmail(email) {
			const user = await users.findOne({ email });
			return user ? toUserRecord(user) : null;
		},

		async findBySingleSignOnId(singleSignOnId) {
			const user = await users.findOne({ singleSignOnId });
			return user ? toUserRecord(user) : null;
		},

		async update(id, changes) {
			const userId = toObjectId(id);
			if (userId) await users.updateOne({ _id: userId }, { $set: changes });
		},

		async updateEmail(id, email) {
			const userId = toObjectId(id);
			if (!userId) return 'updated';
			try {
				await users.updateOne({ _id: userId }, { $set: { email } });
				return 'updated';
			} catch (error) {
				if (isDuplicateKeyError(error)) return 'duplicate';
				throw error;
			}
		},

		async delete(id) {
			const userId = toObjectId(id);
			if (userId) await users.deleteOne({ _id: userId });
		},

		async count(filter = {}) {
			const query: Filter<UserDocument> = {};
			if (filter.role) query.role = filter.role;
			if (filter.disabled !== undefined) query.disabled = filter.disabled;
			return users.countDocuments(query);
		},

		async search({ search, offset, limit }) {
			const filter: Filter<UserDocument> = search
				? { $or: [{ email: containsPattern(search) }, { name: containsPattern(search) }] }
				: {};
			const [matchingUsers, totalCount] = await Promise.all([
				users.find(filter).sort({ createdAt: 1 }).skip(offset).limit(limit).toArray(),
				users.countDocuments(filter)
			]);
			return { users: matchingUsers.map(toUserRecord), totalCount };
		}
	};
}
