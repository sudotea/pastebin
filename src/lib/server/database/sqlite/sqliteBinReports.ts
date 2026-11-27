import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { LanguageId } from '#lib/languages.ts';
import type { BinRepository } from '../types.ts';
import {
	binSummaryColumns,
	likePattern,
	placeholders,
	prefixedColumns,
	toBinSummaryRecord,
	toOptionalDate,
	type BinSummaryRow
} from './sqliteRows.ts';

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

type BinRowWithOwner = BinSummaryRow & { owner_email: string | null };

function withOwnerEmail(row: BinRowWithOwner) {
	return { ...toBinSummaryRecord(row), ownerEmail: row.owner_email };
}

export function createSqliteBinReports(database: DatabaseSync): BinReportMethods {
	const binsWithOwner = `SELECT ${prefixedColumns('bins')}, users.email AS owner_email
		FROM bins LEFT JOIN users ON users.id = bins.owner_id`;

	const selectImageKeys = database.prepare('SELECT image_key FROM bins WHERE image_key IS NOT NULL');
	const selectTotalImageBytes = database.prepare(
		'SELECT COALESCE(SUM(image_size_bytes), 0) AS total FROM bins WHERE image_key IS NOT NULL'
	);
	const selectRecent = database.prepare(
		`SELECT ${binSummaryColumns} FROM bins ORDER BY created_at DESC LIMIT ?`
	);
	const selectLargest = database.prepare(`${binsWithOwner} ORDER BY bins.size_bytes DESC LIMIT ?`);
	const selectStorageByOwner = database.prepare(`
		SELECT bins.owner_id, users.email AS owner_email, COUNT(*) AS bin_count,
			COALESCE(SUM(bins.size_bytes), 0) AS total_bytes
		FROM bins LEFT JOIN users ON users.id = bins.owner_id
		GROUP BY bins.owner_id ORDER BY total_bytes DESC LIMIT ?
	`);
	const selectOwnerTotals = database.prepare(`
		SELECT
			COUNT(*) AS bin_count,
			COALESCE(SUM(CASE WHEN language = 'img' THEN 1 ELSE 0 END), 0) AS image_count,
			COALESCE(SUM(size_bytes), 0) AS total_bytes,
			COALESCE(SUM(image_size_bytes), 0) AS image_bytes,
			COALESCE(SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END), 0) AS recent_count,
			MIN(created_at) AS first_created_at,
			MAX(created_at) AS last_created_at
		FROM bins WHERE owner_id = ?
	`);
	const selectOwnerLanguages = database.prepare(`
		SELECT language, COUNT(*) AS bin_count FROM bins
		WHERE owner_id = ? GROUP BY language ORDER BY bin_count DESC
	`);

	return {
		async search({ search, offset, limit }) {
			const whereClause = search ? `WHERE bins.name LIKE ? ESCAPE '\\' OR bins.public_id = ?` : '';
			const values: SQLInputValue[] = search ? [likePattern(search), search.toLowerCase()] : [];

			const rows = database
				.prepare(`${binsWithOwner} ${whereClause} ORDER BY bins.created_at DESC LIMIT ? OFFSET ?`)
				.all(...values, limit, offset) as BinRowWithOwner[];
			const { total } = database
				.prepare(`SELECT COUNT(*) AS total FROM bins ${whereClause}`)
				.get(...values) as { total: number };

			return { bins: rows.map(withOwnerEmail), totalCount: total };
		},

		async countByOwners(ownerIds) {
			if (ownerIds.length === 0) return new Map();
			const rows = database
				.prepare(`
					SELECT owner_id, COUNT(*) AS bin_count FROM bins
					WHERE owner_id IN (${placeholders(ownerIds.length)}) GROUP BY owner_id
				`)
				.all(...ownerIds) as { owner_id: string; bin_count: number }[];
			return new Map(rows.map((row) => [row.owner_id, row.bin_count]));
		},

		async listImageKeys() {
			const rows = selectImageKeys.all() as { image_key: string }[];
			return rows.map((row) => row.image_key);
		},

		async totalImageBytes() {
			const { total } = selectTotalImageBytes.get() as { total: number };
			return total;
		},

		async count(filter = {}) {
			const conditions: string[] = [];
			const values: SQLInputValue[] = [];
			if (filter.language) {
				conditions.push('language = ?');
				values.push(filter.language);
			}
			if (filter.createdSince) {
				conditions.push('created_at >= ?');
				values.push(filter.createdSince.getTime());
			}
			const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
			const { total } = database
				.prepare(`SELECT COUNT(*) AS total FROM bins ${whereClause}`)
				.get(...values) as { total: number };
			return total;
		},

		async listRecent(limit) {
			const rows = selectRecent.all(limit) as BinSummaryRow[];
			return rows.map(toBinSummaryRecord);
		},

		async statsForOwner(ownerId, recentSince) {
			const totals = selectOwnerTotals.get(recentSince.getTime(), ownerId) as {
				bin_count: number;
				image_count: number;
				total_bytes: number;
				image_bytes: number;
				recent_count: number;
				first_created_at: number | null;
				last_created_at: number | null;
			};
			const languageRows = selectOwnerLanguages.all(ownerId) as {
				language: LanguageId;
				bin_count: number;
			}[];

			return {
				binCount: totals.bin_count,
				imageCount: totals.image_count,
				totalBytes: totals.total_bytes,
				imageBytes: totals.image_bytes,
				recentCount: totals.recent_count,
				firstCreatedAt: toOptionalDate(totals.first_created_at),
				lastCreatedAt: toOptionalDate(totals.last_created_at),
				languages: languageRows.map((row) => ({ language: row.language, count: row.bin_count }))
			};
		},

		async listLargest(limit) {
			const rows = selectLargest.all(limit) as BinRowWithOwner[];
			return rows.map(withOwnerEmail);
		},

		async storageByOwner(limit) {
			const rows = selectStorageByOwner.all(limit) as {
				owner_id: string | null;
				owner_email: string | null;
				bin_count: number;
				total_bytes: number;
			}[];
			return rows.map((row) => ({
				ownerId: row.owner_id,
				ownerEmail: row.owner_email,
				binCount: row.bin_count,
				totalBytes: row.total_bytes
			}));
		}
	};
}
