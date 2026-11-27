import { AwsClient } from 'aws4fetch';
import {
	S3_ACCESS_KEY,
	S3_BUCKET,
	S3_ENDPOINT,
	S3_REGION,
	S3_SECRET_KEY
} from '$app/env/private';

const requestTimeoutMs = 30_000;
let storageClient: AwsClient | null = null;
let bucketReady: Promise<void> | null = null;

function getClient(): AwsClient {
	if (!S3_ACCESS_KEY || !S3_SECRET_KEY) throw new Error('S3_ACCESS_KEY and S3_SECRET_KEY must be set');
	storageClient ??= new AwsClient({
		accessKeyId: S3_ACCESS_KEY,
		secretAccessKey: S3_SECRET_KEY,
		region: S3_REGION,
		service: 's3'
	});
	return storageClient;
}

function bucketUrl(query = ''): string {
	return `${S3_ENDPOINT}/${encodeURIComponent(S3_BUCKET)}${query}`;
}

function objectUrl(key: string): string {
	const encodedKey = key.split('/').map(encodeURIComponent).join('/');
	return `${S3_ENDPOINT}/${encodeURIComponent(S3_BUCKET)}/${encodedKey}`;
}

async function sendRequest(url: string, init: RequestInit = {}): Promise<Response> {
	return getClient().fetch(url, { ...init, signal: AbortSignal.timeout(requestTimeoutMs) });
}

async function createBucketIfMissing(): Promise<void> {
	const headResponse = await sendRequest(bucketUrl(), { method: 'HEAD' });
	if (headResponse.ok) return;
	if (headResponse.status !== 404) {
		throw new Error(`Storage bucket check failed with ${headResponse.status}`);
	}
	const createResponse = await sendRequest(bucketUrl(), { method: 'PUT' });
	if (!createResponse.ok && createResponse.status !== 409) {
		throw new Error(`Could not create storage bucket: ${createResponse.status}`);
	}
}

function ensureBucket(): Promise<void> {
	bucketReady ??= createBucketIfMissing().catch((error) => {
		bucketReady = null;
		throw error;
	});
	return bucketReady;
}

export async function putObject(key: string, bytes: Uint8Array, contentType: string) {
	await ensureBucket();
	const response = await sendRequest(objectUrl(key), {
		method: 'PUT',
		body: new Uint8Array(bytes),
		headers: { 'Content-Type': contentType }
	});
	if (!response.ok) throw new Error(`Image upload failed with ${response.status}`);
}

export async function getObject(key: string): Promise<Response | null> {
	const response = await sendRequest(objectUrl(key));
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Image download failed with ${response.status}`);
	return response;
}

export async function deleteObject(key: string): Promise<void> {
	const response = await sendRequest(objectUrl(key), { method: 'DELETE' });
	if (!response.ok && response.status !== 404) {
		throw new Error(`Image delete failed with ${response.status}`);
	}
}

export async function deleteObjectQuietly(key: string): Promise<void> {
	try {
		await deleteObject(key);
	} catch (error) {
		console.error(`Could not delete stored object ${key}`, error);
	}
}

function readXmlValues(xml: string, tagName: string): string[] {
	const pattern = new RegExp(`<${tagName}>([^<]*)</${tagName}>`, 'g');
	return Array.from(xml.matchAll(pattern), (match) => match[1].replaceAll('&amp;', '&'));
}

export async function listObjectKeys(prefix: string): Promise<string[]> {
	await ensureBucket();
	const keys: string[] = [];
	let continuationToken: string | null = null;

	do {
		const query = new URLSearchParams({ 'list-type': '2', prefix, 'max-keys': '1000' });
		if (continuationToken) query.set('continuation-token', continuationToken);

		const response = await sendRequest(bucketUrl(`?${query}`));
		if (!response.ok) throw new Error(`Listing stored objects failed with ${response.status}`);

		const xml = await response.text();
		keys.push(...readXmlValues(xml, 'Key'));
		const isTruncated = readXmlValues(xml, 'IsTruncated')[0] === 'true';
		continuationToken = isTruncated ? (readXmlValues(xml, 'NextContinuationToken')[0] ?? null) : null;
	} while (continuationToken);

	return keys;
}

export async function pingStorage(): Promise<number> {
	const startedAt = performance.now();
	await ensureBucket();
	const response = await sendRequest(bucketUrl(), { method: 'HEAD' });
	if (!response.ok) throw new Error(`Storage responded with ${response.status}`);
	return performance.now() - startedAt;
}
