import type { BinSort, BinVisibility } from './types.ts';

const minuteMs = 60 * 1000;
const hourMs = 60 * minuteMs;
const dayMs = 24 * hourMs;

export const expiryChoices = [
	{ id: 'never', label: 'Never', durationMs: null },
	{ id: '10m', label: '10 minutes', durationMs: 10 * minuteMs },
	{ id: '1h', label: '1 hour', durationMs: hourMs },
	{ id: '1d', label: '1 day', durationMs: dayMs },
	{ id: '1w', label: '1 week', durationMs: 7 * dayMs },
	{ id: '1mo', label: '1 month', durationMs: 30 * dayMs }
] as const;

export type ExpiryChoiceId = (typeof expiryChoices)[number]['id'];

export const anonymousBinLifetimeMs = 7 * dayMs;

export const anonymousExpiryChoices = expiryChoices.filter(
	(choice) => choice.durationMs !== null && choice.durationMs <= anonymousBinLifetimeMs
);

export const visibilityChoices: { id: BinVisibility; label: string; description: string }[] = [
	{ id: 'link', label: 'Anyone with the link', description: 'The default. Not listed anywhere.' },
	{ id: 'password', label: 'Password protected', description: 'Encrypted. Only people with the password can open it.' },
	{ id: 'private', label: 'Only me', description: 'Only you can open it while signed in.' }
];

export const binSortChoices: { id: BinSort; label: string }[] = [
	{ id: 'newest', label: 'Newest first' },
	{ id: 'oldest', label: 'Oldest first' },
	{ id: 'name', label: 'Name' },
	{ id: 'largest', label: 'Largest' },
	{ id: 'views', label: 'Most viewed' }
];

export const minBinPasswordLength = 4;

export function isExpiryChoice(value: unknown): value is ExpiryChoiceId {
	return expiryChoices.some((choice) => choice.id === value);
}

export function isVisibility(value: unknown): value is BinVisibility {
	return visibilityChoices.some((choice) => choice.id === value);
}

export function isBinSort(value: unknown): value is BinSort {
	return binSortChoices.some((choice) => choice.id === value);
}

export function expiryDate(choiceId: ExpiryChoiceId, now = Date.now()): Date | null {
	const choice = expiryChoices.find((expiryChoice) => expiryChoice.id === choiceId);
	return choice?.durationMs ? new Date(now + choice.durationMs) : null;
}

export function limitAnonymousExpiry(expiresAt: Date | null, now = Date.now()): Date {
	const latestExpiry = now + anonymousBinLifetimeMs;
	return expiresAt && expiresAt.getTime() < latestExpiry ? expiresAt : new Date(latestExpiry);
}
