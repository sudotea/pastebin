import { updateEmail } from './accountManagement.ts';
import { findTargetUser, toAdminUserSummary, type AdminResult } from './adminUsers.ts';
import { revokeAllApiKeys } from './apiKeys.ts';
import { deleteBinsByOwner } from './binRemoval.ts';
import { getDatabase } from './database/index.ts';
import { hashPassword } from './passwords.ts';
import { isEmailEnabled } from './mailer.ts';
import { createResetLink, emailResetLink } from './passwordResets.ts';
import { deleteSessionForUser, deleteSessionsForUser, listSessionsForUser } from './sessions.ts';
import { normalizeEmail } from './users.ts';
import type { UserRole } from '#lib/types.ts';

export async function createUserAsAdmin(
	email: string,
	name: string,
	password: string,
	role: UserRole
): Promise<AdminResult> {
	const { users } = await getDatabase();
	const { result } = await users.insert({
		email: normalizeEmail(email),
		name,
		passwordHash: await hashPassword(password),
		singleSignOnId: null,
		role,
		disabled: false,
		mustChangePassword: false,
		createdAt: new Date(),
		lastLoginAt: null
	});
	if (result === 'duplicate') return { ok: false, message: 'An account with this email already exists.' };
	return { ok: true, value: `Created ${role === 'admin' ? 'admin' : 'user'} account for ${email}.` };
}

export async function renameUser(adminId: string, userId: string, name: string): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	const { users } = await getDatabase();
	await users.update(target.value.id, { name });
	return { ok: true, value: `${target.value.email} is now called ${name}.` };
}

export async function signOutUser(adminId: string, userId: string): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	await deleteSessionsForUser(target.value.id);
	return { ok: true, value: `${target.value.email} has been signed out everywhere.` };
}

export async function revokeUserApiKeys(adminId: string, userId: string): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	await revokeAllApiKeys(target.value.id);
	return { ok: true, value: `All API keys for ${target.value.email} have been revoked.` };
}

export async function deleteUserBins(adminId: string, userId: string): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	const removedCount = await deleteBinsByOwner(target.value.id);
	return { ok: true, value: `Deleted ${removedCount} bins owned by ${target.value.email}.` };
}

export async function setMustChangePassword(
	adminId: string,
	userId: string,
	mustChangePassword: boolean
): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	const { users } = await getDatabase();
	await users.update(target.value.id, { mustChangePassword });
	return {
		ok: true,
		value: mustChangePassword
			? `${target.value.email} must choose a new password at their next visit.`
			: `${target.value.email} no longer has to change their password.`
	};
}

export async function changeUserEmail(adminId: string, userId: string, email: string): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	return updateEmail(target.value, email);
}

export async function createUserResetLink(
	adminId: string,
	userId: string,
	origin: string
): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	return { ok: true, value: await createResetLink(target.value, origin) };
}

export async function emailUserResetLink(
	adminId: string,
	userId: string,
	origin: string
): Promise<AdminResult> {
	if (!isEmailEnabled()) return { ok: false, message: 'Email is not set up on this site.' };
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	try {
		await emailResetLink(target.value, origin);
	} catch (sendError) {
		console.error('Sending password reset email failed', sendError);
		return { ok: false, message: 'The email could not be sent. Check the SMTP settings.' };
	}
	return { ok: true, value: `A reset link was emailed to ${target.value.email}.` };
}

export async function revokeUserSession(
	adminId: string,
	userId: string,
	sessionId: string
): Promise<AdminResult> {
	const target = await findTargetUser(adminId, userId);
	if (!target.ok) return target;
	if (!(await deleteSessionForUser(target.value.id, sessionId))) {
		return { ok: false, message: 'That session has already ended.' };
	}
	return { ok: true, value: 'The device has been signed out.' };
}

export async function getUserDetail(userId: string) {
	const { users, bins, apiKeys } = await getDatabase();
	const user = await users.findById(userId);
	if (!user) return null;
	const [binCounts, apiKeyCount, sessions] = await Promise.all([
		bins.countByOwners([user.id]),
		apiKeys.countByUser(user.id),
		listSessionsForUser(user.id)
	]);
	return {
		user: toAdminUserSummary(user, binCounts.get(user.id) ?? 0),
		apiKeyCount,
		sessions
	};
}
