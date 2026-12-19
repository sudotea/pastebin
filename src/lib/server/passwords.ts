import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const passwordHashLength = 64;
const scryptOptions: ScryptOptions = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const hashPrefix = 'scrypt';

export function deriveKey(password: string, salt: Buffer, keyLength = passwordHashLength): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		scrypt(password.normalize('NFKC'), salt, keyLength, scryptOptions, (error, derivedKey) => {
			if (error) reject(error);
			else resolve(derivedKey);
		});
	});
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const derivedKey = await deriveKey(password, salt);
	return [hashPrefix, salt.toString('base64'), derivedKey.toString('base64')].join('$');
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
	const [prefix, saltText, keyText] = storedHash.split('$');
	if (prefix !== hashPrefix || !saltText || !keyText) return false;

	const expectedKey = Buffer.from(keyText, 'base64');
	const derivedKey = await deriveKey(password, Buffer.from(saltText, 'base64'));
	return expectedKey.length === derivedKey.length && timingSafeEqual(expectedKey, derivedKey);
}

const placeholderHash = hashPassword(randomBytes(16).toString('hex'));

export async function simulatePasswordCheck(password: string): Promise<false> {
	await verifyPassword(password, await placeholderHash);
	return false;
}
