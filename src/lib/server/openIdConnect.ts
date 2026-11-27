import { createHash } from 'node:crypto';
import {
	OIDC_CLIENT_ID,
	OIDC_CLIENT_SECRET,
	OIDC_DISPLAY_NAME,
	OIDC_ISSUER,
	OIDC_TRUST_EMAIL
} from '$app/env/private';
import { createSecretToken } from './randomId.ts';

interface ProviderMetadata {
	issuer: string;
	authorization_endpoint: string;
	token_endpoint: string;
	userinfo_endpoint?: string;
	token_endpoint_auth_methods_supported?: string[];
}

interface TokenResponse {
	access_token: string;
	id_token?: string;
	token_type: string;
}

interface ProfileClaims {
	sub: string;
	email?: string;
	email_verified?: boolean | string;
	name?: string;
	preferred_username?: string;
}

interface IdTokenClaims extends ProfileClaims {
	iss: string;
	aud: string | string[];
	exp: number;
	nonce?: string;
}

export interface LoginFlow {
	state: string;
	nonce: string;
	codeVerifier: string;
}

export class SingleSignOnError extends Error {}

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
	if (!response.ok) {
		const responseText = (await response.text()).slice(0, 500);
		throw new Error(`Request to ${url} failed with ${response.status}: ${responseText}`);
	}
	return response.json();
}

async function getProviderMetadata(): Promise<ProviderMetadata> {
	if (cachedMetadata && cachedMetadata.expiresAt > Date.now()) return cachedMetadata.value;

	const issuer = getIssuer();
	const metadata = await fetchJson<ProviderMetadata>(`${issuer}/.well-known/openid-configuration`);
	if (metadata.issuer.replace(/\/+$/, '') !== issuer) {
		throw new Error(`The identity provider issuer ${metadata.issuer} does not match OIDC_ISSUER ${issuer}`);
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

function withoutTrailingSlash(value: string): string {
	return value.replace(/\/+$/, '');
}

function verifyIdTokenClaims(claims: IdTokenClaims, metadata: ProviderMetadata, nonce: string) {
	const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
	if (withoutTrailingSlash(claims.iss) !== withoutTrailingSlash(metadata.issuer)) {
		throw new Error('ID token issuer mismatch');
	}
	if (!audiences.includes(OIDC_CLIENT_ID ?? '')) throw new Error('ID token audience mismatch');
	if (claims.exp * 1000 < Date.now()) throw new Error('ID token has expired');
	if (claims.nonce !== nonce) throw new Error('ID token nonce mismatch');
}

function isTrue(value: boolean | string | undefined): boolean {
	return value === true || value === 'true';
}

async function getProfileClaims(
	metadata: ProviderMetadata,
	accessToken: string,
	idTokenClaims: IdTokenClaims
): Promise<ProfileClaims> {
	if (!metadata.userinfo_endpoint) return idTokenClaims;

	try {
		const userInfo = await fetchJson<ProfileClaims>(metadata.userinfo_endpoint, {
			headers: { Authorization: `Bearer ${accessToken}` }
		});
		if (userInfo.sub !== idTokenClaims.sub) throw new Error('User info subject mismatch');
		return { ...idTokenClaims, ...userInfo };
	} catch (userInfoError) {
		console.error(userInfoError);
		return idTokenClaims;
	}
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

	const profile = await getProfileClaims(metadata, tokens.access_token, claims);
	if (!profile.email) {
		throw new SingleSignOnError(
			'The identity provider did not share an email address. Add the email scope to the provider.'
		);
	}

	return {
		singleSignOnId: `${metadata.issuer}|${claims.sub}`,
		email: profile.email,
		emailVerified: OIDC_TRUST_EMAIL || isTrue(profile.email_verified),
		name: profile.name || profile.preferred_username || profile.email.split('@')[0]
	};
}
