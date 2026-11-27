import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => value?.trim() || undefined;
const requiredAtRuntime = (value: string | undefined) => value?.trim() ?? '';

export const variables = defineEnvVars({
	DATABASE_DRIVER: {
		description: 'Database to use: sqlite or mongodb',
		schema: (value) => {
			const driver = value?.trim().toLowerCase() || 'sqlite';
			if (driver !== 'sqlite' && driver !== 'mongodb') {
				throw new Error('DATABASE_DRIVER must be sqlite or mongodb');
			}
			return driver;
		}
	},
	SQLITE_PATH: {
		description: 'Path to the SQLite database file',
		schema: (value) => value?.trim() || './data/pastebin.db'
	},
	MONGODB_URI: {
		description: 'MongoDB connection string',
		schema: requiredAtRuntime
	},
	MONGODB_DATABASE: {
		description: 'MongoDB database name',
		schema: (value) => value || 'pastebin'
	},
	S3_ENDPOINT: {
		description: 'S3 compatible endpoint for image storage, for example a RustFS server',
		schema: (value) => (value || 'http://localhost:9000').replace(/\/+$/, '')
	},
	S3_REGION: {
		description: 'S3 region',
		schema: (value) => value || 'us-east-1'
	},
	S3_BUCKET: {
		description: 'S3 bucket that stores uploaded images',
		schema: (value) => value || 'pastebin'
	},
	S3_ACCESS_KEY: {
		description: 'S3 access key',
		schema: requiredAtRuntime
	},
	S3_SECRET_KEY: {
		description: 'S3 secret key',
		schema: requiredAtRuntime
	},
	OIDC_ISSUER: {
		description: 'OpenID Connect issuer URL (Keycloak, Authentik, Authelia). Leave empty to disable',
		schema: (value) => optional(value)?.replace(/\/+$/, '')
	},
	OIDC_CLIENT_ID: {
		description: 'OpenID Connect client id',
		schema: optional
	},
	OIDC_CLIENT_SECRET: {
		description: 'OpenID Connect client secret',
		schema: optional
	},
	OIDC_TRUST_EMAIL: {
		description: 'Treat emails from the identity provider as verified so they can link to existing accounts',
		schema: (value) => value?.trim().toLowerCase() === 'true'
	},
	OIDC_DISPLAY_NAME: {
		description: 'Name shown on the single sign-on button',
		schema: (value) => value || 'Single Sign-On'
	},
	SMTP_HOST: {
		description: 'SMTP server for password reset emails. Leave empty to disable email',
		schema: optional
	},
	SMTP_PORT: {
		description: 'SMTP port',
		schema: (value) => Number(value?.trim() || 587)
	},
	SMTP_SECURE: {
		description: 'Use TLS from the start (true for port 465)',
		schema: (value) => value?.trim().toLowerCase() === 'true'
	},
	SMTP_USER: {
		description: 'SMTP user name',
		schema: optional
	},
	SMTP_PASSWORD: {
		description: 'SMTP password',
		schema: optional
	},
	SMTP_FROM: {
		description: 'Sender address for emails, for example "THE BIN <bin@example.com>"',
		schema: optional
	}
});
