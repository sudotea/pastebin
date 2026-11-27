interface RateWindow {
	count: number;
	resetAt: number;
}

const maxTrackedClients = 10_000;

export function createRateLimiter(maxRequests: number, windowMs: number) {
	const windows = new Map<string, RateWindow>();

	function makeRoom(now: number) {
		for (const [clientKey, window] of windows) {
			if (window.resetAt <= now) windows.delete(clientKey);
		}
		const oldestClientKey = windows.keys().next().value;
		if (windows.size >= maxTrackedClients && oldestClientKey !== undefined) {
			windows.delete(oldestClientKey);
		}
	}

	return function isAllowed(clientKey: string): boolean {
		const now = Date.now();
		const window = windows.get(clientKey);
		if (!window || window.resetAt <= now) {
			if (!window && windows.size >= maxTrackedClients) makeRoom(now);
			windows.set(clientKey, { count: 1, resetAt: now + windowMs });
			return true;
		}

		window.count++;
		return window.count <= maxRequests;
	};
}

export const binCreationsPerMinute = 20;
export const binCreationLimiter = createRateLimiter(binCreationsPerMinute, 60_000);
export const loginLimiter = createRateLimiter(10, 60_000);
export const accountLimiter = createRateLimiter(5, 15 * 60_000);
export const registrationLimiter = createRateLimiter(5, 60 * 60_000);
export const pageTimingLimiter = createRateLimiter(60, 60_000);
