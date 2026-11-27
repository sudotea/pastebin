export const maxNameLength = 100;
export const maxContentBytes = 512 * 1024;
export const minPasswordLength = 8;
export const maxPasswordLength = 256;
export const maxEmailLength = 254;
export const hardMaxImageBytes = 100 * 1024 * 1024;
export const allowedImageTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const;

export const defaultSettings = {
	registrationEnabled: true,
	maxImageBytes: 2 * 1024 * 1024,
	maxStorageBytes: 5 * 1024 * 1024 * 1024
};

export function formatBytes(bytes: number): string {
	const units = ['B', 'KB', 'MB', 'GB', 'TB'];
	let value = bytes;
	let unitIndex = 0;
	while (value >= 1024 && unitIndex < units.length - 1) {
		value /= 1024;
		unitIndex++;
	}
	const digits = value >= 10 || unitIndex === 0 ? 0 : 1;
	return `${value.toFixed(digits)} ${units[unitIndex]}`;
}
