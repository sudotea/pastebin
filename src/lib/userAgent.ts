const browserPatterns: [RegExp, string][] = [
	[/Edg\//, 'Edge'],
	[/OPR\/|Opera/, 'Opera'],
	[/Firefox\//, 'Firefox'],
	[/Chrome\//, 'Chrome'],
	[/Safari\//, 'Safari'],
	[/curl\//, 'curl']
];

const systemPatterns: [RegExp, string][] = [
	[/Android/, 'Android'],
	[/iPhone|iPad|iPod/, 'iOS'],
	[/Windows/, 'Windows'],
	[/Mac OS X|Macintosh/, 'macOS'],
	[/CrOS/, 'ChromeOS'],
	[/Linux/, 'Linux']
];

function findMatch(userAgent: string, patterns: [RegExp, string][]): string | null {
	return patterns.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;
}

export function describeDevice(userAgent: string | null): { label: string; isMobile: boolean } {
	if (!userAgent) return { label: 'Unknown device', isMobile: false };
	const browser = findMatch(userAgent, browserPatterns);
	const system = findMatch(userAgent, systemPatterns);
	const label = [browser, system].filter(Boolean).join(' on ') || 'Unknown device';
	return { label, isMobile: /Mobile|Android|iPhone|iPad/.test(userAgent) };
}
