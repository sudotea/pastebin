import { adminPageSize, pageOffset } from './adminBins.ts';
import { limitAnonymousExpiry } from '#lib/binOptions.ts';
import { revokeAllApiKeys } from './apiKeys.ts';
import { deleteBinsByOwner } from './binRemoval.ts';
import { getDatabase, type UserRecord } from './database/index.ts';
import { deleteSessionsForUser } from './sessions.ts';
import { setPassword } from './users.ts';
import type { ValidationResult } from './validation.ts';
import type { AdminUserSummary, UserRole } from '#lib/types.ts';

export type AdminResult = ValidationResult<string>;

export function toAdminUserSummary(user: UserRecord, binCount: number): AdminUserSummary {
	return {
		id: user.id,
		email: user.email,
		name: user.name,
		role: user.role,
		disabled: user.disabled,
		mustChangePassword: user.mustChangePassword,
		hasPassword: Boolean(user.passwordHash),
		hasSingleSignOn: Boolean(user.singleSignOnId),
		binCount,
		createdAt: user.createdAt.toISOString(),
		lastLoginAt: user.lastLoginAt?.toISOString() ?? null
	};
}

export async function listUsers(search: string, currentPage: number) {
	const { users, bins } = await getDatabase();
	const result = await users.search({ search, offset: pageOffset(currentPage), limit: adminPageSize });
	const binCounts = await bins.countByOwners(result.users.map((user) => user.id));
	return {
		users: result.users.map((user) => toAdminUserSummary(user, binCounts.get(user.id) ?? 0)),
		totalCount: result.totalCount
	};
}

export async function findTargetUser(adminId: string, userId: string): Promise<ValidationResult<UserRecord>> {
	if (userId === adminId) return { ok: false, message: 'You cannot change your own account here.' };

	const { users } = await getDatabase();
	const user = userId ? await users.findById(userId) : null;
	if (!user) return { ok: false, message: 'User not found.' };
	return { ok: true, value: user };
}

export async function isLastActiveAdmin(user: UserRecord): Promise<boolean> {
	if (user.role !== 'admin' || user.disabled) return false;
	const { users } = await getDatabase();
	return (await users.count({ role: 'admin', disabled: false })) <= 1;
}

export async function setUserRole(adminId: string, userId: string, role: UserRole): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	if (role === 'user' && (await isLastActiveAdmin(target.value))) {
		return { ok: false, message: 'The site needs at least one admin.' };
	}

	const { users } = await getDatabase();
	await users.update(target.value.id, { role });
	return { ok: true, value: `${target.value.email} is now ${role === 'admin' ? 'an admin' : 'a user'}.` };
}

export async function setUserDisabled(adminId: string, userId: string, disabled: boolean): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	if (disabled && (await isLastActiveAdmin(target.value))) {
		return { ok: false, message: 'The site needs at least one active admin.' };
	}

	const { users } = await getDatabase();
	await users.update(target.value.id, { disabled });
	if (disabled) await deleteSessionsForUser(target.value.id);
	return { ok: true, value: `${target.value.email} has been ${disabled ? 'disabled' : 'enabled'}.` };
}

export async function resetUserPassword(
	adminId: string,
	userId: string,
	password: string,
	mustChangePassword: boolean
): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;

	await setPassword(target.value.id, password, mustChangePassword);
	await deleteSessionsForUser(target.value.id);
	return { ok: true, value: `The password for ${target.value.email} has been reset.` };
}

export async function deleteUser(adminId: string, userId: string, deleteBins: boolean): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	if (await isLastActiveAdmin(target.value)) {
		return { ok: false, message: 'The site needs at least one admin.' };
	}

	await removeAccount(target.value, deleteBins);
	return { ok: true, value: `${target.value.email} has been deleted.` };
}

export async function removeAccount(user: UserRecord, deleteBins: boolean): Promise<void> {
	const { users, bins, passwordResets } = await getDatabase();
	await deleteSessionsForUser(user.id);
	await revokeAllApiKeys(user.id);
	await passwordResets.deleteForUser(user.id);
	if (deleteBins) await deleteBinsByOwner(user.id);
	else await bins.clearOwner(user.id, limitAnonymousExpiry(null));
	await users.delete(user.id);
}
