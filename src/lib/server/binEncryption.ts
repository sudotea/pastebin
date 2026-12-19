import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { deriveKey } from './passwords.ts';

const envelopePrefix = 'enc1';
const cipherName = 'aes-256-gcm';
const keyLength = 32;
const saltLength = 16;
const nonceLength = 12;
const tagLength = 16;

export interface BinKey {
	salt: Buffer;
	key: Buffer;
}

interface Envelope {
	salt: Buffer;
	sealedBytes: Buffer;
}

function readEnvelope(content: string): Envelope | null {
	const [prefix, saltText, sealedText, ...extraParts] = content.split('.');
	if (prefix !== envelopePrefix || !saltText || !sealedText || extraParts.length > 0) return null;
	const salt = Buffer.from(saltText, 'base64url');
	if (salt.length !== saltLength) return null;
	return { salt, sealedBytes: Buffer.from(sealedText, 'base64url') };
}

export function isEncryptedContent(content: string): boolean {
	return readEnvelope(content) !== null;
}

export async function createBinKey(password: string): Promise<BinKey> {
	const salt = randomBytes(saltLength);
	return { salt, key: await deriveKey(password, salt, keyLength) };
}

export async function deriveBinKey(content: string, password: string): Promise<BinKey | null> {
	const envelope = readEnvelope(content);
	if (!envelope) return null;
	return { salt: envelope.salt, key: await deriveKey(password, envelope.salt, keyLength) };
}

export function encryptBytes(bytes: Uint8Array, binKey: BinKey): Buffer {
	const nonce = randomBytes(nonceLength);
	const cipher = createCipheriv(cipherName, binKey.key, nonce, { authTagLength: tagLength });
	const encryptedBytes = Buffer.concat([cipher.update(bytes), cipher.final()]);
	return Buffer.concat([nonce, cipher.getAuthTag(), encryptedBytes]);
}

export function decryptBytes(sealedBytes: Uint8Array, binKey: BinKey): Buffer | null {
	const sealed = Buffer.from(sealedBytes);
	if (sealed.length < nonceLength + tagLength) return null;
	try {
		const nonce = sealed.subarray(0, nonceLength);
		const decipher = createDecipheriv(cipherName, binKey.key, nonce, { authTagLength: tagLength });
		decipher.setAuthTag(sealed.subarray(nonceLength, nonceLength + tagLength));
		return Buffer.concat([decipher.update(sealed.subarray(nonceLength + tagLength)), decipher.final()]);
	} catch {
		return null;
	}
}

export function encryptText(text: string, binKey: BinKey): string {
	const sealedText = encryptBytes(Buffer.from(text, 'utf8'), binKey).toString('base64url');
	return [envelopePrefix, binKey.salt.toString('base64url'), sealedText].join('.');
}

export function decryptText(content: string, binKey: BinKey): string | null {
	const envelope = readEnvelope(content);
	if (!envelope || !envelope.salt.equals(binKey.salt)) return null;
	return decryptBytes(envelope.sealedBytes, binKey)?.toString('utf8') ?? null;
}

export function binKeyToText(binKey: BinKey): string {
	return `${binKey.salt.toString('base64url')}.${binKey.key.toString('base64url')}`;
}

export function binKeyFromText(text: string): BinKey | null {
	const [saltText, keyText, ...extraParts] = text.split('.');
	if (!saltText || !keyText || extraParts.length > 0) return null;
	const salt = Buffer.from(saltText, 'base64url');
	const key = Buffer.from(keyText, 'base64url');
	if (salt.length !== saltLength || key.length !== keyLength) return null;
	return { salt, key };
}
