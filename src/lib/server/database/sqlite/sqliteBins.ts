import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { BinSort } from '#lib/types.ts';
import type { BinRepository } from '../types.ts';
import { createSqliteBinReports } from './sqliteBinReports.ts';
import {
	binSummaryColumns,
	isUniqueConstraintError,
	likePattern,
	placeholders,
	toBinRecord,
	toBinSummaryRecord,
	type BinRow,
	type BinSummaryRow
} from './sqliteRows.ts';

const sortOrders: Record<BinSort, string> = {
	newest: 'created_at DESC',
	oldest: 'created_at ASC',
	name: 'name COLLATE NOCASE ASC',
	largest: 'size_bytes DESC',
	views: 'view_count DESC'
};

type RemovableRow = Pick<BinRow, 'public_id' | 'image_key' | 'size_bytes'>;

function toRemovableBin(row: RemovableRow) {
	return { publicId: row.public_id, imageKey: row.image_key, sizeBytes: row.size_bytes };
}

export function createSqliteBinRepository(database: DatabaseSync): BinRepository {
	const insertBin = database.prepare(`
		INSERT INTO bins (public_id, name, language, content, image_key, image_mime_type,
			image_size_bytes, size_bytes, owner_id, visibility, password_hash, expires_at,
			burn_after_reading, view_count, last_viewed_at, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`);
	const selectBin = database.prepare('SELECT * FROM bins WHERE public_id = ?');
	const updateBin = database.prepare(`
		UPDATE bins SET name = ?, language = ?, content = ?, size_bytes = ?, visibility = ?,
			password_hash = ?, updated_at = ?
		WHERE public_id = ? AND owner_id = ?
	`);
	const updateImage = database.prepare(`
		UPDATE bins SET image_key = ?, image_mime_type = ?, image_size_bytes = ?
		WHERE public_id = ? AND owner_id = ?
	`);
	const updateExpiry = database.prepare(
		'UPDATE bins SET expires_at = ? WHERE public_id = ? AND owner_id = ?'
	);
	const recordView = database.prepare(
		'UPDATE bins SET view_count = view_count + 1, last_viewed_at = ? WHERE public_id = ?'
	);
	const selectExpired = database.prepare(`
		SELECT public_id, image_key, size_bytes FROM bins
		WHERE expires_at IS NOT NULL AND expires_at <= ? LIMIT ?
	`);
	const clearOwner = database.prepare(`
		UPDATE bins SET owner_id = NULL,
			expires_at = CASE WHEN expires_at IS NULL OR expires_at > ? THEN ? ELSE expires_at END
		WHERE owner_id = ?
	`);

	function runInTransaction<T>(work: () => T): T {
		database.exec('BEGIN');
		try {
			const result = work();
			database.exec('COMMIT');
			return result;
		} catch (error) {
			database.exec('ROLLBACK');
			throw error;
		}
	}

	return {
		...createSqliteBinReports(database),

		async insert(bin) {
			try {
				insertBin.run(
					bin.publicId,
					bin.name,
					bin.language,
					bin.content,
					bin.image?.key ?? null,
					bin.image?.mimeType ?? null,
					bin.image?.sizeBytes ?? null,
					bin.sizeBytes,
					bin.ownerId,
					bin.visibility,
					bin.passwordHash,
					bin.expiresAt?.getTime() ?? null,
					bin.burnAfterReading ? 1 : 0,
					bin.viewCount,
					bin.lastViewedAt?.getTime() ?? null,
					bin.createdAt.getTime(),
					bin.updatedAt.getTime()
				);
				return 'inserted';
			} catch (error) {
				if (isUniqueConstraintError(error)) return 'duplicate';
				throw error;
			}
		},

		async findByPublicId(publicId) {
			const row = selectBin.get(publicId) as BinRow | undefined;
			return row ? toBinRecord(row) : null;
		},

		async listByOwner(ownerId, query) {
			const conditions = ['owner_id = ?', '(expires_at IS NULL OR expires_at > ?)'];
			const values: SQLInputValue[] = [ownerId, Date.now()];
			if (query.language) {
				conditions.push('language = ?');
				values.push(query.language);
			}
			if (query.search) {
				conditions.push(`name LIKE ? ESCAPE '\\'`);
				values.push(likePattern(query.search));
			}
			const rows = database
				.prepare(`
					SELECT ${binSummaryColumns} FROM bins WHERE ${conditions.join(' AND ')}
					ORDER BY ${sortOrders[query.sort]} LIMIT ? OFFSET ?
				`)
				.all(...values, query.limit, query.offset ?? 0) as BinSummaryRow[];
			return rows.map(toBinSummaryRecord);
		},

		async update(publicId, ownerId, changes) {
			return runInTransaction(() => {
				const result = updateBin.run(
					changes.name,
					changes.language,
					changes.content,
					changes.sizeBytes,
					changes.visibility,
					changes.passwordHash,
					changes.updatedAt.getTime(),
					publicId,
					ownerId
				);
				if (changes.image) {
					const { key, mimeType, sizeBytes } = changes.image;
					updateImage.run(key, mimeType, sizeBytes, publicId, ownerId);
				}
				if (changes.expiresAt !== undefined) {
					updateExpiry.run(changes.expiresAt?.getTime() ?? null, publicId, ownerId);
				}
				return Number(result.changes) === 1;
			});
		},

		async recordView(publicId, viewedAt) {
			recordView.run(viewedAt.getTime(), publicId);
		},

		async findRemovable(filter) {
			const conditions: string[] = [];
			const values: SQLInputValue[] = [];
			if (filter.publicId) {
				conditions.push('public_id = ?');
				values.push(filter.publicId);
			}
			if (filter.ownerId) {
				conditions.push('owner_id = ?');
				values.push(filter.ownerId);
			}
			const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
			const rows = database
				.prepare(`SELECT public_id, image_key, size_bytes FROM bins ${whereClause}`)
				.all(...values) as RemovableRow[];
			return rows.map(toRemovableBin);
		},

		async findRemovableExpired(now, limit) {
			const rows = selectExpired.all(now.getTime(), limit) as RemovableRow[];
			return rows.map(toRemovableBin);
		},

		async deleteByPublicIds(publicIds) {
			if (publicIds.length === 0) return;
			database
				.prepare(`DELETE FROM bins WHERE public_id IN (${placeholders(publicIds.length)})`)
				.run(...publicIds);
		},

		async clearOwner(ownerId, latestExpiry) {
			clearOwner.run(latestExpiry.getTime(), latestExpiry.getTime(), ownerId);
		}
	};
}
