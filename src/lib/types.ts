import type { LanguageId } from './languages.ts';

export type UserRole = 'admin' | 'user';

export type BinVisibility = 'link' | 'password' | 'private';

export type BinSort = 'newest' | 'oldest' | 'name' | 'largest' | 'views';

export interface SessionUser {
	id: string;
	email: string;
	name: string;
	role: UserRole;
	mustChangePassword: boolean;
}

export interface SessionSummary {
	id: string;
	userAgent: string | null;
	ipAddress: string | null;
	createdAt: string;
	lastSeenAt: string;
	isCurrent: boolean;
}

export interface SiteSettings {
	registrationEnabled: boolean;
	maxImageBytes: number;
	maxStorageBytes: number;
}

export interface PublicSiteSettings {
	registrationEnabled: boolean;
	maxImageBytes: number;
	singleSignOnName: string | null;
}

export interface BinSummary {
	id: string;
	name: string;
	language: LanguageId;
	sizeBytes: number;
	visibility: BinVisibility;
	expiresAt: string | null;
	burnAfterReading: boolean;
	viewCount: number;
	lastViewedAt: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface ApiKeySummary {
	id: string;
	name: string;
	keyPrefix: string;
	createdAt: string;
	lastUsedAt: string | null;
}

export interface StorageReport {
	largestBins: AdminBinSummary[];
	owners: { ownerId: string | null; ownerEmail: string | null; binCount: number; totalBytes: number }[];
}

export interface BinDetails extends BinSummary {
	content: string;
	isOwner: boolean;
	canManage: boolean;
	isEmbeddable: boolean;
}

export interface AccountStats {
	binCount: number;
	textCount: number;
	imageCount: number;
	totalBytes: number;
	imageBytes: number;
	recentCount: number;
	firstCreatedAt: string | null;
	lastCreatedAt: string | null;
	languages: { language: LanguageId; count: number }[];
}

export interface AdminBinSummary extends BinSummary {
	ownerEmail: string | null;
}

export interface AdminUserSummary {
	id: string;
	email: string;
	name: string;
	role: UserRole;
	disabled: boolean;
	mustChangePassword: boolean;
	hasPassword: boolean;
	hasSingleSignOn: boolean;
	binCount: number;
	createdAt: string;
	lastLoginAt: string | null;
}
