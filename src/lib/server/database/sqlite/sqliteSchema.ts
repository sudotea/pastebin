import type { DatabaseSync } from 'node:sqlite';

const migrations = [
	`
	CREATE TABLE users (
		id TEXT PRIMARY KEY,
		email TEXT NOT NULL UNIQUE,
		name TEXT NOT NULL,
		password_hash TEXT,
		single_sign_on_id TEXT UNIQUE,
		role TEXT NOT NULL CHECK (role IN ('admin', 'user')),
		disabled INTEGER NOT NULL DEFAULT 0,
		created_at INTEGER NOT NULL,
		last_login_at INTEGER
	);

	CREATE TABLE bins (
		public_id TEXT PRIMARY KEY,
		name TEXT NOT NULL,
		language TEXT NOT NULL,
		content TEXT NOT NULL,
		image_key TEXT,
		image_mime_type TEXT,
		image_size_bytes INTEGER,
		size_bytes INTEGER NOT NULL DEFAULT 0,
		owner_id TEXT,
		created_at INTEGER NOT NULL,
		updated_at INTEGER NOT NULL
	);
	CREATE INDEX bins_owner_created ON bins (owner_id, created_at DESC);
	CREATE INDEX bins_created ON bins (created_at DESC);

	CREATE TABLE sessions (
		token_hash TEXT PRIMARY KEY,
		user_id TEXT NOT NULL,
		expires_at INTEGER NOT NULL,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX sessions_user ON sessions (user_id);
	CREATE INDEX sessions_expires ON sessions (expires_at);

	CREATE TABLE settings (
		id TEXT PRIMARY KEY,
		data TEXT NOT NULL
	);

	CREATE TABLE counters (
		id TEXT PRIMARY KEY,
		value INTEGER NOT NULL
	);
	`,
	`
	ALTER TABLE bins ADD COLUMN visibility TEXT NOT NULL DEFAULT 'link';
	ALTER TABLE bins ADD COLUMN password_hash TEXT;
	ALTER TABLE bins ADD COLUMN expires_at INTEGER;
	ALTER TABLE bins ADD COLUMN burn_after_reading INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE bins ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE bins ADD COLUMN last_viewed_at INTEGER;
	CREATE INDEX bins_expires ON bins (expires_at) WHERE expires_at IS NOT NULL;
	CREATE INDEX bins_size ON bins (size_bytes DESC);

	CREATE TABLE api_keys (
		id TEXT PRIMARY KEY,
		user_id TEXT NOT NULL,
		name TEXT NOT NULL,
		key_hash TEXT NOT NULL UNIQUE,
		key_prefix TEXT NOT NULL,
		created_at INTEGER NOT NULL,
		last_used_at INTEGER
	);
	CREATE INDEX api_keys_user ON api_keys (user_id);
	`,
	`
	ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;
	ALTER TABLE sessions ADD COLUMN user_agent TEXT;
	ALTER TABLE sessions ADD COLUMN ip_address TEXT;
	ALTER TABLE sessions ADD COLUMN last_seen_at INTEGER;
	UPDATE sessions SET last_seen_at = created_at;

	CREATE TABLE password_resets (
		token_hash TEXT PRIMARY KEY,
		user_id TEXT NOT NULL,
		expires_at INTEGER NOT NULL,
		created_at INTEGER NOT NULL
	);
	CREATE INDEX password_resets_user ON password_resets (user_id);
	`
];

export function applyMigrations(database: DatabaseSync) {
	const { user_version: currentVersion } = database.prepare('PRAGMA user_version').get() as {
		user_version: number;
	};

	for (let version = currentVersion; version < migrations.length; version++) {
		database.exec('BEGIN');
		try {
			database.exec(migrations[version]);
			database.exec(`PRAGMA user_version = ${version + 1}`);
			database.exec('COMMIT');
		} catch (error) {
			database.exec('ROLLBACK');
			throw error;
		}
	}
}
