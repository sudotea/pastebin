import { getDatabase, type UserRecord } from './database/index.ts';
import { sendPasswordResetEmail } from './mailer.ts';
import { createSecretToken, hashToken } from './randomId.ts';
import { deleteSessionsForUser } from './sessions.ts';
import { setPassword } from './users.ts';

const resetLifetimeMs = 60 * 60 * 1000;
const resetTokenPattern = /^[A-Za-z0-9_-]{43}$/;

export async function createResetLink(user: UserRecord, origin: string): Promise<string> {
	const { passwordResets } = await getDatabase();
	const token = createSecretToken();
	const now = new Date();
	await passwordResets.deleteForUser(user.id);
	await passwordResets.insert({
		tokenHash: await hashToken(token),
		userId: user.id,
		expiresAt: new Date(now.getTime() + resetLifetimeMs),
		createdAt: now
	});
	return `${origin}/reset-password/${token}`;
}

export async function emailResetLink(user: UserRecord, origin: string): Promise<void> {
	await sendPasswordResetEmail(user.email, await createResetLink(user, origin));
}

export async function findResetUser(token: string): Promise<UserRecord | null> {
	if (!resetTokenPattern.test(token)) return null;
	const { passwordResets, users } = await getDatabase();
	const reset = await passwordResets.findValid(await hashToken(token), new Date());
	if (!reset) return null;
	const user = await users.findById(reset.userId);
	return user && !user.disabled ? user : null;
}

export async function completePasswordReset(token: string, newPassword: string): Promise<boolean> {
	if (!resetTokenPattern.test(token)) return false;
	const { passwordResets, users } = await getDatabase();
	const reset = await passwordResets.consume(await hashToken(token), new Date());
	if (!reset) return false;

	const user = await users.findById(reset.userId);
	if (!user || user.disabled) return false;

	await setPassword(user.id, newPassword);
	await passwordResets.deleteForUser(user.id);
	await deleteSessionsForUser(user.id);
	return true;
}
