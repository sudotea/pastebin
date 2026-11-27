import type { Collection, Filter, Sort } from 'mongodb';
import type { BinSort } from '#lib/types.ts';
import type { BinRepository } from '../types.ts';
import { createMongoBinReports } from './mongoBinReports.ts';
import {
	binSummaryProjection,
	containsPattern,
	isDuplicateKeyError,
	notExpiredFilter,
	toBinRecord,
	toBinSummaryRecord,
	toObjectId,
	type BinDocument
} from './mongoDocuments.ts';

const sortOrders: Record<BinSort, Sort> = {
	newest: { createdAt: -1 },
	oldest: { createdAt: 1 },
	name: { name: 1 },
	largest: { sizeBytes: -1 },
	views: { viewCount: -1 }
};

const removableProjection = { publicId: 1, image: 1, sizeBytes: 1 } as const;

function toRemovableBin(bin: Pick<BinDocument, 'publicId' | 'image' | 'sizeBytes'>) {
	return {
		publicId: bin.publicId,
		imageKey: bin.image?.key ?? null,
		sizeBytes: bin.sizeBytes ?? 0
	};
}

export function createMongoBinRepository(bins: Collection<BinDocument>): BinRepository {
	return {
		...createMongoBinReports(bins),

		async insert(bin) {
			const ownerId = bin.ownerId ? toObjectId(bin.ownerId) : null;
			try {
				await bins.insertOne({ ...bin, ownerId });
				return 'inserted';
			} catch (error) {
				if (isDuplicateKeyError(error)) return 'duplicate';
				throw error;
			}
		},

		async findByPublicId(publicId) {
			const bin = await bins.findOne({ publicId });
			return bin ? toBinRecord(bin) : null;
		},

		async listByOwner(ownerId, query) {
			const ownerObjectId = toObjectId(ownerId);
			if (!ownerObjectId) return [];

			const filter: Filter<BinDocument> = { ownerId: ownerObjectId, ...notExpiredFilter(new Date()) };
			if (query.language) filter.language = query.language;
			if (query.search) filter.name = containsPattern(query.search);

			const ownedBins = await bins
				.find(filter, { projection: binSummaryProjection })
				.sort(sortOrders[query.sort])
				.skip(query.offset ?? 0)
				.limit(query.limit)
				.toArray();
			return ownedBins.map(toBinSummaryRecord);
		},

		async update(publicId, ownerId, changes) {
			const ownerObjectId = toObjectId(ownerId);
			if (!ownerObjectId) return false;
			const result = await bins.updateOne({ publicId, ownerId: ownerObjectId }, { $set: changes });
			return result.matchedCount === 1;
		},

		async recordView(publicId, viewedAt) {
			await bins.updateOne(
				{ publicId },
				{ $inc: { viewCount: 1 }, $set: { lastViewedAt: viewedAt } }
			);
		},

		async findRemovable(filter) {
			const query: Filter<BinDocument> = {};
			if (filter.publicId) query.publicId = filter.publicId;
			if (filter.ownerId) {
				const ownerObjectId = toObjectId(filter.ownerId);
				if (!ownerObjectId) return [];
				query.ownerId = ownerObjectId;
			}
			const removableBins = await bins.find(query, { projection: removableProjection }).toArray();
			return removableBins.map(toRemovableBin);
		},

		async findRemovableExpired(now, limit) {
			const expiredBins = await bins
				.find({ expiresAt: { $ne: null, $lte: now } }, { projection: removableProjection })
				.limit(limit)
				.toArray();
			return expiredBins.map(toRemovableBin);
		},

		async deleteByPublicIds(publicIds) {
			if (publicIds.length > 0) await bins.deleteMany({ publicId: { $in: publicIds } });
		},

		async clearOwner(ownerId, latestExpiry) {
			const ownerObjectId = toObjectId(ownerId);
			if (!ownerObjectId) return;
			await bins.updateMany(
				{ ownerId: ownerObjectId, expiresAt: { $ne: null, $lte: latestExpiry } },
				{ $set: { ownerId: null } }
			);
			await bins.updateMany(
				{ ownerId: ownerObjectId },
				{ $set: { ownerId: null, expiresAt: latestExpiry } }
			);
		}
	};
}
