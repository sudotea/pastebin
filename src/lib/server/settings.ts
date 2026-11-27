import { getDatabase } from './database/index.ts';
import { defaultSettings } from '#lib/limits.ts';
import type { SiteSettings } from '#lib/types.ts';

const cacheLifetimeMs = 15_000;
let cachedSettings: { value: SiteSettings; expiresAt: number } | null = null;

export async function getSettings(): Promise<SiteSettings> {
	if (cachedSettings && cachedSettings.expiresAt > Date.now()) return cachedSettings.value;

	const { settings } = await getDatabase();
	const value: SiteSettings = { ...defaultSettings, ...(await settings.get()) };

	cachedSettings = { value, expiresAt: Date.now() + cacheLifetimeMs };
	return value;
}

export async function updateSettings(changes: SiteSettings): Promise<void> {
	const { settings } = await getDatabase();
	await settings.save(changes);
	cachedSettings = null;
}
