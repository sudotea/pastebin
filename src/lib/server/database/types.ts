import type { LanguageId } from '#lib/languages.ts';
import type { BinSort, BinVisibility, SiteSettings, UserRole } from '#lib/types.ts';

export interface StoredImage {
	key: string;
	mimeType: string;
	sizeBytes: number;
}

export interface BinRecord {
	publicId: string;
	name: string;
	language: LanguageId;
	content: string;
	image: StoredImage | null;
	sizeBytes: number;
	ownerId: string | null;
	visibility: BinVisibility;
	passwordHash: string | null;
	expiresAt: Date | null;
	burnAfterReading: boolean;
	viewCount: number;
	lastViewedAt: Date | null;
	createdAt: Date;
	updatedAt: Date;
}

export type BinSummaryRecord = Pick<
	BinRecord,
	| 'publicId'
	| 'name'
	| 'language'
	| 'sizeBytes'
	| 'visibility'
	| 'expiresAt'
	| 'burnAfterReading'
	| 'viewCount'
	| 'lastViewedAt'
	| 'createdAt'
	| 'updatedAt'
>;

export type BinWithOwner = BinSummaryRecord & { ownerEmail: string | null };

export interface BinChanges {
	name: string;
	language: LanguageId;
	content: string;
	sizeBytes: number;
	visibility: BinVisibility;
	passwordHash: string | null;
	updatedAt: Date;
	image?: StoredImage;
	expiresAt?: Date | null;
}

export interface OwnerBinQuery {
	search: string;
	language: LanguageId | null;
	sort: BinSort;
	limit: number;
	offset?: number;
}

export interface OwnerStorage {
	ownerId: string | null;
	ownerEmail: string | null;
	binCount: number;
	totalBytes: number;
}

export interface OwnerBinStats {
	binCount: number;
	imageCount: number;
	totalBytes: number;
	imageBytes: number;
	recentCount: number;
	firstCreatedAt: Date | null;
	lastCreatedAt: Date | null;
	languages: { language: LanguageId; count: number }[];
}

export interface RemovableBin {
	publicId: string;
	imageKey: string | null;
	sizeBytes: number;
}

export interface UserRecord {
	id: string;
	email: string;
	name: string;
	passwordHash: string | null;
	singleSignOnId: string | null;
	role: UserRole;
	disabled: boolean;
	mustChangePassword: boolean;
	createdAt: Date;
	lastLoginAt: Date | null;
}

export type NewUser = Omit<UserRecord, 'id'>;

export type UserChanges = Partial<
	Pick<
		UserRecord,
		| 'name'
		| 'passwordHash'
		| 'singleSignOnId'
		| 'role'
		| 'disabled'
		| 'mustChangePassword'
		| 'lastLoginAt'
	>
>;

export interface SessionRecord {
	tokenHash: string;
	userId: string;
	userAgent: string | null;
	ipAddress: string | null;
	expiresAt: Date;
	createdAt: Date;
	lastSeenAt: Date;
}

export interface PasswordResetRecord {
	tokenHash: string;
	userId: string;
	expiresAt: Date;
	createdAt: Date;
}

export interface ApiKeyRecord {
	id: string;
	userId: string;
	name: string;
	keyHash: string;
	keyPrefix: string;
	createdAt: Date;
	lastUsedAt: Date | null;
}

export interface PageRequest {
	search: string;
	offset: number;
	limit: number;
}

export type InsertResult = 'inserted' | 'duplicate';

export interface BinRepository {
	insert(bin: BinRecord): Promise<InsertResult>;
	findByPublicId(publicId: string): Promise<BinRecord | null>;
	listByOwner(ownerId: string, query: OwnerBinQuery): Promise<BinSummaryRecord[]>;
	recordView(publicId: string, viewedAt: Date): Promise<void>;
	findRemovableExpired(now: Date, limit: number): Promise<RemovableBin[]>;
	listLargest(limit: number): Promise<BinWithOwner[]>;
	storageByOwner(limit: number): Promise<OwnerStorage[]>;
	update(publicId: string, ownerId: string, changes: BinChanges): Promise<boolean>;
	findRemovable(filter: { publicId?: string; ownerId?: string }): Promise<RemovableBin[]>;
	deleteByPublicIds(publicIds: string[]): Promise<void>;
	clearOwner(ownerId: string, latestExpiry: Date): Promise<void>;
	search(request: PageRequest): Promise<{ bins: BinWithOwner[]; totalCount: number }>;
	countByOwners(ownerIds: string[]): Promise<Map<string, number>>;
	listImageKeys(): Promise<string[]>;
	totalImageBytes(): Promise<number>;
	count(filter?: { language?: LanguageId; createdSince?: Date }): Promise<number>;
	listRecent(limit: number): Promise<BinSummaryRecord[]>;
	statsForOwner(ownerId: string, recentSince: Date): Promise<OwnerBinStats>;
}

export interface UserRepository {
	insert(user: NewUser): Promise<{ result: InsertResult; user: UserRecord | null }>;
	findById(id: string): Promise<UserRecord | null>;
	findByEmail(email: string): Promise<UserRecord | null>;
	findBySingleSignOnId(singleSignOnId: string): Promise<UserRecord | null>;
	update(id: string, changes: UserChanges): Promise<void>;
	updateEmail(id: string, email: string): Promise<'updated' | 'duplicate'>;
	delete(id: string): Promise<void>;
	count(filter?: { role?: UserRole; disabled?: boolean }): Promise<number>;
	search(request: PageRequest): Promise<{ users: UserRecord[]; totalCount: number }>;
}

export interface SessionRepository {
	insert(session: SessionRecord): Promise<void>;
	findWithUser(
		tokenHash: string
	): Promise<{ expiresAt: Date; lastSeenAt: Date; user: UserRecord } | null>;
	listForUser(userId: string): Promise<SessionRecord[]>;
	updateExpiry(tokenHash: string, expiresAt: Date): Promise<void>;
	touch(tokenHash: string, lastSeenAt: Date): Promise<void>;
	deleteOneForUser(userId: string, tokenHash: string): Promise<boolean>;
	deleteByTokenHash(tokenHash: string): Promise<void>;
	deleteForUser(userId: string, keptTokenHash: string | null): Promise<void>;
	deleteAll(keptTokenHash: string | null): Promise<number>;
	deleteExpired(): Promise<void>;
	countActive(): Promise<number>;
}

export interface SettingsRepository {
	get(): Promise<Partial<SiteSettings> | null>;
	save(settings: SiteSettings): Promise<void>;
}

export interface CounterRepository {
	claim(id: string): Promise<boolean>;
	release(id: string): Promise<void>;
}

export interface ApiKeyRepository {
	insert(apiKey: ApiKeyRecord): Promise<void>;
	listByUser(userId: string): Promise<ApiKeyRecord[]>;
	findWithUserByHash(keyHash: string): Promise<{ apiKey: ApiKeyRecord; user: UserRecord } | null>;
	countByUser(userId: string): Promise<number>;
	markUsed(id: string, usedAt: Date): Promise<void>;
	delete(id: string, userId: string): Promise<boolean>;
	deleteForUser(userId: string): Promise<void>;
}

export interface PasswordResetRepository {
	insert(reset: PasswordResetRecord): Promise<void>;
	findValid(tokenHash: string, now: Date): Promise<PasswordResetRecord | null>;
	consume(tokenHash: string, now: Date): Promise<PasswordResetRecord | null>;
	deleteForUser(userId: string): Promise<void>;
	deleteExpired(now: Date): Promise<void>;
}

export interface Database {
	driverName: string;
	bins: BinRepository;
	users: UserRepository;
	sessions: SessionRepository;
	settings: SettingsRepository;
	counters: CounterRepository;
	apiKeys: ApiKeyRepository;
	passwordResets: PasswordResetRepository;
	ping(): Promise<number>;
}
