import { cleanText, type ValidationResult } from './validation.ts';
import { maxEmailLength, maxPasswordLength, minPasswordLength } from '#lib/limits.ts';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const maxDisplayNameLength = 64;

export function readString(formData: FormData, fieldName: string): string {
	const value = formData.get(fieldName);
	return typeof value === 'string' ? value : '';
}

export function validateEmail(value: string): ValidationResult<string> {
	const email = value.trim().toLowerCase();
	if (email.length > maxEmailLength || !emailPattern.test(email)) {
		return { ok: false, message: 'Enter a valid email address.' };
	}
	return { ok: true, value: email };
}

export function validatePassword(password: string, confirmation?: string): ValidationResult<string> {
	if (password.length < minPasswordLength) {
		return { ok: false, message: `Passwords must be at least ${minPasswordLength} characters.` };
	}
	if (password.length > maxPasswordLength) {
		return { ok: false, message: `Passwords must be at most ${maxPasswordLength} characters.` };
	}
	if (confirmation !== undefined && password !== confirmation) {
		return { ok: false, message: 'The passwords do not match.' };
	}
	return { ok: true, value: password };
}

export function validateDisplayName(value: string, fallback: string): string {
	return cleanText(value, maxDisplayNameLength) || fallback.slice(0, maxDisplayNameLength);
}
