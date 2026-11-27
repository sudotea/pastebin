import type { LanguageId } from '#lib/languages.ts';
import type { BinVisibility, UserRole } from '#lib/types.ts';
import type { BinRecord, BinSummaryRecord, UserRecord } from '../types.ts';

export interface UserRow {
	id: string;
	email: string;
	name: string;
	password_hash: string | null;
	single_sign_on_id: string | null;
	role: UserRole;
	disabled: number;
	must_change_password: number;
	created_at: number;
	last_login_at: number | null;
}

export interface BinRow {
	public_id: string;
	name: string;
	language: LanguageId;
	content: string;
	image_key: string | null;
	image_mime_type: string | null;
	image_size_bytes: number | null;
	size_bytes: number;
	owner_id: string | null;
	visibility: BinVisibility;
	password_hash: string | null;
	expires_at: number | null;
	burn_after_reading: number;
	view_count: number;
	last_viewed_at: number | null;
	created_at: number;
	updated_at: number;
}

export type BinSummaryRow = Pick<
	BinRow,
	| 'public_id'
	| 'name'
	| 'language'
	| 'size_bytes'
	| 'visibility'
	| 'expires_at'
	| 'burn_after_reading'
	| 'view_count'
	| 'last_viewed_at'
	| 'created_at'
	| 'updated_at'
>;

export const binSummaryColumns = [
	'public_id',
	'name',
	'language',
	'size_bytes',
	'visibility',
	'expires_at',
	'burn_after_reading',
	'view_count',
	'last_viewed_at',
	'created_at',
	'updated_at'
].join(', ');

export function prefixedColumns(tableName: string): string {
	return binSummaryColumns
		.split(', ')
		.map((column) => `${tableName}.${column}`)
		.join(', ');
}

export function toOptionalDate(timestamp: number | null): Date | null {
	return timestamp === null ? null : new Date(timestamp);
}

const uniqueConstraintCode = 2067;
const primaryKeyConstraintCode = 1555;

export function isUniqueConstraintError(error: unknown): boolean {
	const errorCode = (error as { errcode?: number } | null)?.errcode;
	return errorCode === uniqueConstraintCode || errorCode === primaryKeyConstraintCode;
}

export function toUserRecord(row: UserRow): UserRecord {
	return {
		id: row.id,
		email: row.email,
		name: row.name,
		passwordHash: row.password_hash,
		singleSignOnId: row.single_sign_on_id,
		role: row.role,
		disabled: row.disabled === 1,
		mustChangePassword: row.must_change_password === 1,
		createdAt: new Date(row.created_at),
		lastLoginAt: toOptionalDate(row.last_login_at)
	};
}

export function toBinSummaryRecord(row: BinSummaryRow): BinSummaryRecord {
	return {
		publicId: row.public_id,
		name: row.name,
		language: row.language,
		sizeBytes: row.size_bytes,
		visibility: row.visibility,
		expiresAt: toOptionalDate(row.expires_at),
		burnAfterReading: row.burn_after_reading === 1,
		viewCount: row.view_count,
		lastViewedAt: toOptionalDate(row.last_viewed_at),
		createdAt: new Date(row.created_at),
		updatedAt: new Date(row.updated_at)
	};
}

export function toBinRecord(row: BinRow): BinRecord {
	return {
		...toBinSummaryRecord(row),
		content: row.content,
		ownerId: row.owner_id,
		passwordHash: row.password_hash,
		image:
			row.image_key !== null && row.image_mime_type !== null
				? { key: row.image_key, mimeType: row.image_mime_type, sizeBytes: row.image_size_bytes ?? 0 }
				: null
	};
}

export function likePattern(search: string): string {
	return `%${search.replace(/[\\%_]/g, '\\$&')}%`;
}

export function placeholders(count: number): string {
	return Array.from({ length: count }, () => '?').join(', ');
}
