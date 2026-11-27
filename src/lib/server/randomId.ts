const idAlphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
const largestUnbiasedByte = 256 - (256 % idAlphabet.length);

export const binIdLength = 10;
export const binIdPattern = /^[a-z0-9]{10}$/;

export function createBinId(): string {
	let binId = '';
	while (binId.length < binIdLength) {
		const randomBytes = crypto.getRandomValues(new Uint8Array(binIdLength * 2));
		for (const byte of randomBytes) {
			if (byte >= largestUnbiasedByte) continue;
			binId += idAlphabet[byte % idAlphabet.length];
			if (binId.length === binIdLength) break;
		}
	}
	return binId;
}

export function createSecretToken(): string {
	const randomBytes = crypto.getRandomValues(new Uint8Array(32));
	return Buffer.from(randomBytes).toString('base64url');
}

export async function hashToken(token: string): Promise<string> {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
	return Buffer.from(digest).toString('hex');
}
