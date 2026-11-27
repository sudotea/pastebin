import { MongoServerError, ObjectId } from 'mongodb';
import type { LanguageId } from '#lib/languages.ts';
import type { BinVisibility, SiteSettings, UserRole } from '#lib/types.ts';
import type { BinRecord, BinSummaryRecord, StoredImage, UserRecord } from '../types.ts';

export interface BinDocument {
	publicId: string;
	name: string;
	language: LanguageId;
	content: string;
	image: StoredImage | null;
	sizeBytes: number;
	ownerId: ObjectId | null;
	visibility?: BinVisibility;
	passwordHash?: string | null;
	expiresAt?: Date | null;
	burnAfterReading?: boolean;
	viewCount?: number;
	lastViewedAt?: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export interface ApiKeyDocument {
	_id: string;
	userId: ObjectId;
	name: string;
	keyHash: string;
	keyPrefix: string;
	createdAt: Date;
	lastUsedAt: Date | null;
}

export interface UserDocument {
	_id: ObjectId;
	email: string;
	name: string;
	passwordHash: string | null;
	singleSignOnId: string | null;
	role: UserRole;
	disabled: boolean;
	mustChangePassword?: boolean;
	createdAt: Date;
	lastLoginAt: Date | null;
}

export interface SessionDocument {
	tokenHash: string;
	userId: ObjectId;
	userAgent?: string | null;
	ipAddress?: string | null;
	expiresAt: Date;
	createdAt: Date;
	lastSeenAt?: Date;
}

export interface PasswordResetDocument {
	tokenHash: string;
	userId: ObjectId;
	expiresAt: Date;
	createdAt: Date;
}

export interface SettingsDocument extends SiteSettings {
	_id: 'site';
}

export interface CounterDocument {
	_id: string;
	value: number;
}

const duplicateKeyErrorCode = 11000;

export function isDuplicateKeyError(error: unknown): boolean {
	return error instanceof MongoServerError && error.code === duplicateKeyErrorCode;
}

export function toObjectId(id: string): ObjectId | null {
	return ObjectId.isValid(id) && id.length === 24 ? new ObjectId(id) : null;
}

export function toObjectIds(ids: string[]): ObjectId[] {
	return ids.map(toObjectId).filter((id): id is ObjectId => id !== null);
}

export function toUserRecord(user: UserDocument): UserRecord {
	return {
		id: user._id.toHexString(),
		email: user.email,
		name: user.name,
		passwordHash: user.passwordHash,
		singleSignOnId: user.singleSignOnId,
		role: user.role,
		disabled: user.disabled,
		mustChangePassword: user.mustChangePassword ?? false,
		createdAt: user.createdAt,
		lastLoginAt: user.lastLoginAt
	};
}

export const binSummaryProjection = {
	_id: 0,
	publicId: 1,
	name: 1,
	language: 1,
	sizeBytes: 1,
	visibility: 1,
	expiresAt: 1,
	burnAfterReading: 1,
	viewCount: 1,
	lastViewedAt: 1,
	createdAt: 1,
	updatedAt: 1
} as const;

type BinSummaryFields = Pick<BinDocument, keyof typeof binSummaryProjection & keyof BinDocument>;

export function toBinSummaryRecord(bin: BinSummaryFields): BinSummaryRecord {
	return {
		publicId: bin.publicId,
		name: bin.name,
		language: bin.language,
		sizeBytes: bin.sizeBytes ?? 0,
		visibility: bin.visibility ?? 'link',
		expiresAt: bin.expiresAt ?? null,
		burnAfterReading: bin.burnAfterReading ?? false,
		viewCount: bin.viewCount ?? 0,
		lastViewedAt: bin.lastViewedAt ?? null,
		createdAt: bin.createdAt,
		updatedAt: bin.updatedAt
	};
}

export function toBinRecord(bin: BinDocument): BinRecord {
	return {
		...toBinSummaryRecord(bin),
		content: bin.content,
		image: bin.image,
		ownerId: bin.ownerId?.toHexString() ?? null,
		passwordHash: bin.passwordHash ?? null
	};
}

export function notExpiredFilter(now: Date) {
	return { $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }] };
}

export function escapeRegex(text: string): string {
	return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function containsPattern(search: string) {
	return { $regex: escapeRegex(search), $options: 'i' };
}
