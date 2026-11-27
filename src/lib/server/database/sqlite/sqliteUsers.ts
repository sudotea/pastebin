import { randomUUID } from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';
import type { UserChanges, UserRepository } from '../types.ts';
import { isUniqueConstraintError, likePattern, toUserRecord, type UserRow } from './sqliteRows.ts';

const changeColumns: Record<keyof UserChanges, string> = {
	name: 'name',
	passwordHash: 'password_hash',
	singleSignOnId: 'single_sign_on_id',
	role: 'role',
	disabled: 'disabled',
	mustChangePassword: 'must_change_password',
	lastLoginAt: 'last_login_at'
};

function toColumnValue(value: UserChanges[keyof UserChanges]): SQLInputValue {
	if (value instanceof Date) return value.getTime();
	if (typeof value === 'boolean') return value ? 1 : 0;
	return value ?? null;
}

export function createSqliteUserRepository(database: DatabaseSync): UserRepository {
	const insertUser = database.prepare(`
		INSERT INTO users (id, email, name, password_hash, single_sign_on_id, role, disabled,
			must_change_password, created_at, last_login_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`);
	const selectById = database.prepare('SELECT * FROM users WHERE id = ?');
	const selectByEmail = database.prepare('SELECT * FROM users WHERE email = ?');
	const selectBySingleSignOnId = database.prepare('SELECT * FROM users WHERE single_sign_on_id = ?');
	const deleteUser = database.prepare('DELETE FROM users WHERE id = ?');
	const updateEmail = database.prepare('UPDATE users SET email = ? WHERE id = ?');

	return {
		async insert(newUser) {
			const user = { id: randomUUID(), ...newUser };
			try {
				insertUser.run(
					user.id,
					user.email,
					user.name,
					user.passwordHash,
					user.singleSignOnId,
					user.role,
					user.disabled ? 1 : 0,
					user.mustChangePassword ? 1 : 0,
					user.createdAt.getTime(),
					user.lastLoginAt?.getTime() ?? null
				);
				return { result: 'inserted', user };
			} catch (error) {
				if (isUniqueConstraintError(error)) return { result: 'duplicate', user: null };
				throw error;
			}
		},

		async findById(id) {
			const row = selectById.get(id) as UserRow | undefined;
			return row ? toUserRecord(row) : null;
		},

		async findByEmail(email) {
			const row = selectByEmail.get(email) as UserRow | undefined;
			return row ? toUserRecord(row) : null;
		},

		async findBySingleSignOnId(singleSignOnId) {
			const row = selectBySingleSignOnId.get(singleSignOnId) as UserRow | undefined;
			return row ? toUserRecord(row) : null;
		},

		async update(id, changes) {
			const changedFields = (Object.keys(changeColumns) as (keyof UserChanges)[]).filter(
				(field) => changes[field] !== undefined
			);
			if (changedFields.length === 0) return;
			const assignments = changedFields.map((field) => `${changeColumns[field]} = ?`).join(', ');
			const values = changedFields.map((field) => toColumnValue(changes[field]));
			database.prepare(`UPDATE users SET ${assignments} WHERE id = ?`).run(...values, id);
		},

		async updateEmail(id, email) {
			try {
				updateEmail.run(email, id);
				return 'updated';
			} catch (error) {
				if (isUniqueConstraintError(error)) return 'duplicate';
				throw error;
			}
		},

		async delete(id) {
			deleteUser.run(id);
		},

		async count(filter = {}) {
			const conditions: string[] = [];
			const values: SQLInputValue[] = [];
			if (filter.role) {
				conditions.push('role = ?');
				values.push(filter.role);
			}
			if (filter.disabled !== undefined) {
				conditions.push('disabled = ?');
				values.push(filter.disabled ? 1 : 0);
			}
			const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
			const { total } = database
				.prepare(`SELECT COUNT(*) AS total FROM users ${whereClause}`)
				.get(...values) as { total: number };
			return total;
		},

		async search({ search, offset, limit }) {
			const whereClause = search
				? `WHERE email LIKE ? ESCAPE '\\' OR name LIKE ? ESCAPE '\\'`
				: '';
			const values: SQLInputValue[] = search ? [likePattern(search), likePattern(search)] : [];
			const rows = database
				.prepare(`SELECT * FROM users ${whereClause} ORDER BY created_at ASC LIMIT ? OFFSET ?`)
				.all(...values, limit, offset) as UserRow[];
			const { total } = database
				.prepare(`SELECT COUNT(*) AS total FROM users ${whereClause}`)
				.get(...values) as { total: number };
			return { users: rows.map(toUserRecord), totalCount: total };
		}
	};
}
