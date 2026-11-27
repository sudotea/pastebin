import {
	expiryDate,
	isExpiryChoice,
	isVisibility,
	minBinPasswordLength,
	type ExpiryChoiceId
} from '#lib/binOptions.ts';
import { maxPasswordLength } from '#lib/limits.ts';
import type { BinVisibility } from '#lib/types.ts';
import { hashPassword } from './passwords.ts';
import type { ValidationResult } from './validation.ts';

export interface BinSettingsInput {
	visibility: BinVisibility;
	password: string | null;
	expiry: ExpiryChoiceId | 'keep';
	burnAfterReading: boolean;
}

export interface RawBinSettings {
	visibility?: unknown;
	password?: unknown;
	expiry?: unknown;
	burnAfterReading?: unknown;
}

interface SettingsContext {
	isSignedIn: boolean;
	isImage: boolean;
	isEditing: boolean;
	hasExistingPassword: boolean;
}

function readFlag(value: unknown): boolean {
	return value === true || value === 'true' || value === 'on';
}

export function readBinSettingsForm(formData: FormData): RawBinSettings {
	return {
		visibility: formData.get('visibility') ?? undefined,
		password: formData.get('binPassword') ?? undefined,
		expiry: formData.get('expiry') ?? undefined,
		burnAfterReading: formData.get('burnAfterReading') ?? undefined
	};
}

export function parseBinSettings(
	rawSettings: RawBinSettings,
	context: SettingsContext
): ValidationResult<BinSettingsInput> {
	const visibility = rawSettings.visibility ?? 'link';
	if (!isVisibility(visibility)) return { ok: false, message: 'Unknown visibility option.' };
	if (visibility === 'private' && !context.isSignedIn) {
		return { ok: false, message: 'Sign in to create bins that only you can see.' };
	}

	const expiry = rawSettings.expiry ?? (context.isEditing ? 'keep' : 'never');
	if (expiry !== 'keep' && !isExpiryChoice(expiry)) {
		return { ok: false, message: 'Unknown expiry option.' };
	}
	if (expiry === 'keep' && !context.isEditing) return { ok: false, message: 'Choose when the bin expires.' };

	const password = typeof rawSettings.password === 'string' && rawSettings.password ? rawSettings.password : null;
	if (visibility === 'password') {
		const canKeepPassword = context.isEditing && context.hasExistingPassword && !password;
		if (!canKeepPassword && (!password || password.length < minBinPasswordLength)) {
			return {
				ok: false,
				message: `Bin passwords must be at least ${minBinPasswordLength} characters.`
			};
		}
		if (password && password.length > maxPasswordLength) {
			return { ok: false, message: 'That password is too long.' };
		}
	}

	const burnAfterReading = readFlag(rawSettings.burnAfterReading);
	if (burnAfterReading && context.isImage) {
		return { ok: false, message: 'Burn after reading is only available for text bins.' };
	}
	if (burnAfterReading && visibility === 'private') {
		return { ok: false, message: 'Private bins cannot burn after reading.' };
	}

	return {
		ok: true,
		value: {
			visibility,
			password: visibility === 'password' ? password : null,
			expiry,
			burnAfterReading
		}
	};
}

export async function resolvePasswordHash(
	settings: BinSettingsInput,
	existingHash: string | null
): Promise<string | null> {
	if (settings.visibility !== 'password') return null;
	if (settings.password) return hashPassword(settings.password);
	return existingHash;
}

export function resolveExpiry(settings: BinSettingsInput): Date | null | undefined {
	return settings.expiry === 'keep' ? undefined : expiryDate(settings.expiry);
}
