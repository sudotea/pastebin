import type { Collection, Filter } from 'mongodb';
import type { LanguageId } from '#lib/languages.ts';
import type { BinRepository, BinWithOwner, OwnerBinStats } from '../types.ts';
import {
	binSummaryProjection,
	containsPattern,
	toBinSummaryRecord,
	toObjectId,
	toObjectIds,
	type BinDocument
} from './mongoDocuments.ts';

type BinReportMethods = Pick<
	BinRepository,
	| 'search'
	| 'countByOwners'
	| 'listImageKeys'
	| 'totalImageBytes'
	| 'count'
	| 'listRecent'
	| 'statsForOwner'
	| 'listLargest'
	| 'storageByOwner'
>;

const ownerEmailLookup = {
	$lookup: {
		from: 'users',
		localField: 'ownerId',
		foreignField: '_id',
		as: 'owner',
		pipeline: [{ $project: { email: 1 } }]
	}
};

function withOwnerEmail(bin: BinDocument & { owner: { email: string }[] }): BinWithOwner {
	return { ...toBinSummaryRecord(bin), ownerEmail: bin.owner[0]?.email ?? null };
}

export function createMongoBinReports(bins: Collection<BinDocument>): BinReportMethods {
	return {
		async search({ search, offset, limit }) {
			const filter: Filter<BinDocument> = search
				? { $or: [{ name: containsPattern(search) }, { publicId: search.toLowerCase() }] }
				: {};

			const [matchingBins, totalCount] = await Promise.all([
				bins
					.aggregate<BinDocument & { owner: { email: string }[] }>([
						{ $match: filter },
						{ $sort: { createdAt: -1 } },
						{ $skip: offset },
						{ $limit: limit },
						ownerEmailLookup
					])
					.toArray(),
				bins.countDocuments(filter)
			]);

			return {
				bins: matchingBins.map(withOwnerEmail),
				totalCount
			};
		},

		async countByOwners(ownerIds) {
			const counts = await bins
				.aggregate<{ _id: { toHexString(): string }; count: number }>([
					{ $match: { ownerId: { $in: toObjectIds(ownerIds) } } },
					{ $group: { _id: '$ownerId', count: { $sum: 1 } } }
				])
				.toArray();
			return new Map(counts.map((entry) => [entry._id.toHexString(), entry.count]));
		},

		async listImageKeys() {
			const imageBins = await bins
				.find({ image: { $ne: null } }, { projection: { 'image.key': 1 } })
				.toArray();
			return imageBins.flatMap((bin) => (bin.image ? [bin.image.key] : []));
		},

		async totalImageBytes() {
			const [total] = await bins
				.aggregate<{ usedBytes: number }>([
					{ $match: { image: { $ne: null } } },
					{ $group: { _id: null, usedBytes: { $sum: '$image.sizeBytes' } } }
				])
				.toArray();
			return total?.usedBytes ?? 0;
		},

		async count(filter = {}) {
			const query: Filter<BinDocument> = {};
			if (filter.language) query.language = filter.language;
			if (filter.createdSince) query.createdAt = { $gte: filter.createdSince };
			return Object.keys(query).length === 0
				? bins.estimatedDocumentCount()
				: bins.countDocuments(query);
		},

		async listRecent(limit) {
			const recentBins = await bins
				.find({}, { projection: binSummaryProjection })
				.sort({ createdAt: -1 })
				.limit(limit)
				.toArray();
			return recentBins.map(toBinSummaryRecord);
		},

		async statsForOwner(ownerId, recentSince) {
			const emptyStats = {
				binCount: 0,
				imageCount: 0,
				totalBytes: 0,
				imageBytes: 0,
				recentCount: 0,
				firstCreatedAt: null,
				lastCreatedAt: null,
				languages: []
			};
			const ownerObjectId = toObjectId(ownerId);
			if (!ownerObjectId) return emptyStats;

			const [result] = await bins
				.aggregate<{
					totals: Omit<OwnerBinStats, 'languages'>[];
					languages: { _id: LanguageId; count: number }[];
				}>([
					{ $match: { ownerId: ownerObjectId } },
					{
						$facet: {
							totals: [
								{
									$group: {
										_id: null,
										binCount: { $sum: 1 },
										imageCount: { $sum: { $cond: [{ $eq: ['$language', 'img'] }, 1, 0] } },
										totalBytes: { $sum: { $ifNull: ['$sizeBytes', 0] } },
										imageBytes: { $sum: { $ifNull: ['$image.sizeBytes', 0] } },
										recentCount: { $sum: { $cond: [{ $gte: ['$createdAt', recentSince] }, 1, 0] } },
										firstCreatedAt: { $min: '$createdAt' },
										lastCreatedAt: { $max: '$createdAt' }
									}
								},
								{ $project: { _id: 0 } }
							],
							languages: [
								{ $group: { _id: '$language', count: { $sum: 1 } } },
								{ $sort: { count: -1 } }
							]
						}
					}
				])
				.toArray();

			const totals = result?.totals[0];
			if (!totals) return emptyStats;
			return {
				...totals,
				languages: result.languages.map((entry) => ({ language: entry._id, count: entry.count }))
			};
		},

		async listLargest(limit) {
			const largestBins = await bins
				.aggregate<BinDocument & { owner: { email: string }[] }>([
					{ $sort: { sizeBytes: -1 } },
					{ $limit: limit },
					ownerEmailLookup
				])
				.toArray();
			return largestBins.map(withOwnerEmail);
		},

		async storageByOwner(limit) {
			const owners = await bins
				.aggregate<{
					_id: { toHexString(): string } | null;
					binCount: number;
					totalBytes: number;
					owner: { email: string }[];
				}>([
					{
						$group: {
							_id: '$ownerId',
							binCount: { $sum: 1 },
							totalBytes: { $sum: { $ifNull: ['$sizeBytes', 0] } }
						}
					},
					{ $sort: { totalBytes: -1 } },
					{ $limit: limit },
					{
						$lookup: {
							from: 'users',
							localField: '_id',
							foreignField: '_id',
							as: 'owner',
							pipeline: [{ $project: { email: 1 } }]
						}
					}
				])
				.toArray();
			return owners.map((entry) => ({
				ownerId: entry._id?.toHexString() ?? null,
				ownerEmail: entry.owner[0]?.email ?? null,
				binCount: entry.binCount,
				totalBytes: entry.totalBytes
			}));
		}
	};
}
