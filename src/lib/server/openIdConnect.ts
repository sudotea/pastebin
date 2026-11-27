import { createHash } from 'node:crypto';
import {
	OIDC_CLIENT_ID,
	OIDC_CLIENT_SECRET,
	OIDC_DISPLAY_NAME,
	OIDC_ISSUER
} from '$app/env/private';
import { createSecretToken } from './randomId.ts';

interface ProviderMetadata {
	issuer: string;
	authorization_endpoint: string;
	token_endpoint: string;
	userinfo_endpoint: string;
	token_endpoint_auth_methods_supported?: string[];
}

interface TokenResponse {
	access_token: string;
	id_token?: string;
	token_type: string;
}

interface IdTokenClaims {
	iss: string;
	sub: string;
	aud: string | string[];
	exp: number;
	nonce?: string;
}

interface UserInfo {
	sub: string;
	email?: string;
	email_verified?: boolean;
	name?: string;
	preferred_username?: string;
}

export interface LoginFlow {
	state: string;
	nonce: string;
	codeVerifier: string;
}

export interface SingleSignOnIdentity {
	singleSignOnId: string;
	email: string;
	emailVerified: boolean;
	name: string;
}

const requestTimeoutMs = 10_000;
const metadataLifetimeMs = 60 * 60 * 1000;
let cachedMetadata: { value: ProviderMetadata; expiresAt: number } | null = null;

export function isSingleSignOnEnabled(): boolean {
	return Boolean(OIDC_ISSUER && OIDC_CLIENT_ID && OIDC_CLIENT_SECRET);
}

export function getSingleSignOnName(): string | null {
	return isSingleSignOnEnabled() ? OIDC_DISPLAY_NAME : null;
}

function getIssuer(): string {
	if (!OIDC_ISSUER) throw new Error('OIDC_ISSUER is not set');
	return OIDC_ISSUER;
}

async function fetchJson<T>(url: string, init: RequestInit = {}): Promise<T> {
	const response = await fetch(url, { ...init, signal: AbortSignal.timeout(requestTimeoutMs) });
	if (!response.ok) throw new Error(`Request to ${new URL(url).pathname} failed with ${response.status}`);
	return response.json();
}

async function getProviderMetadata(): Promise<ProviderMetadata> {
	if (cachedMetadata && cachedMetadata.expiresAt > Date.now()) return cachedMetadata.value;

	const issuer = getIssuer();
	const metadata = await fetchJson<ProviderMetadata>(`${issuer}/.well-known/openid-configuration`);
	if (metadata.issuer.replace(/\/+$/, '') !== issuer) {
		throw new Error('The identity provider returned a different issuer than OIDC_ISSUER');
	}

	cachedMetadata = { value: metadata, expiresAt: Date.now() + metadataLifetimeMs };
	return metadata;
}

function createCodeChallenge(codeVerifier: string): string {
	return createHash('sha256').update(codeVerifier).digest('base64url');
}

export function getCallbackUrl(origin: string): string {
	return `${origin}/auth/oidc/callback`;
}

export function createLoginFlow(): LoginFlow {
	return { state: createSecretToken(), nonce: createSecretToken(), codeVerifier: createSecretToken() };
}

export async function getAuthorizationUrl(origin: string, flow: LoginFlow): Promise<string> {
	const metadata = await getProviderMetadata();
	const authorizationUrl = new URL(metadata.authorization_endpoint);
	authorizationUrl.search = new URLSearchParams({
		client_id: OIDC_CLIENT_ID ?? '',
		redirect_uri: getCallbackUrl(origin),
		response_type: 'code',
		scope: 'openid email profile',
		state: flow.state,
		nonce: flow.nonce,
		code_challenge: createCodeChallenge(flow.codeVerifier),
		code_challenge_method: 'S256'
	}).toString();
	return authorizationUrl.toString();
}

function buildTokenRequest(metadata: ProviderMetadata, body: URLSearchParams): RequestInit {
	const clientId = OIDC_CLIENT_ID ?? '';
	const clientSecret = OIDC_CLIENT_SECRET ?? '';
	const supportedMethods = metadata.token_endpoint_auth_methods_supported ?? ['client_secret_basic'];
	const headers: Record<string, string> = { 'Content-Type': 'application/x-www-form-urlencoded' };

	if (supportedMethods.includes('client_secret_basic')) {
		const credentials = `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`;
		headers.Authorization = `Basic ${Buffer.from(credentials).toString('base64')}`;
	} else {
		body.set('client_id', clientId);
		body.set('client_secret', clientSecret);
	}
	return { method: 'POST', headers, body };
}

function decodeIdToken(idToken: string): IdTokenClaims {
	const payload = idToken.split('.')[1];
	if (!payload) throw new Error('Malformed ID token');
	return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
}

function verifyIdTokenClaims(claims: IdTokenClaims, metadata: ProviderMetadata, nonce: string) {
	const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	if (claims.iss !== metadata.issuer) throw new Error('ID token issuer mismatch');
	if (!audiences.includes(OIDC_CLIENT_ID ?? '')) throw new Error('ID token audience mismatch');
	if (claims.exp * 1000 < Date.now()) throw new Error('ID token has expired');
	if (claims.nonce !== nonce) throw new Error('ID token nonce mismatch');
}

export async function completeLogin(
	origin: string,
	code: string,
	flow: LoginFlow
): Promise<SingleSignOnIdentity> {
	const metadata = await getProviderMetadata();
	const tokenBody = new URLSearchParams({
		grant_type: 'authorization_code',
		code,
		redirect_uri: getCallbackUrl(origin),
		code_verifier: flow.codeVerifier
	});
	const tokens = await fetchJson<TokenResponse>(
		metadata.token_endpoint,
		buildTokenRequest(metadata, tokenBody)
	);
	if (!tokens.id_token) throw new Error('The identity provider did not return an ID token');

	const claims = decodeIdToken(tokens.id_token);
	verifyIdTokenClaims(claims, metadata, flow.nonce);

	const userInfo = await fetchJson<UserInfo>(metadata.userinfo_endpoint, {
		headers: { Authorization: `Bearer ${tokens.access_token}` }
	});
	if (userInfo.sub !== claims.sub) throw new Error('User info subject mismatch');
	if (!userInfo.email) throw new Error('The identity provider did not share an email address');

	return {
		singleSignOnId: `${metadata.issuer}|${claims.sub}`,
		email: userInfo.email,
		emailVerified: userInfo.email_verified === true,
		name: userInfo.name || userInfo.preferred_username || userInfo.email.split('@')[0]
	};
}
