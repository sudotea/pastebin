import type { Cookies } from '@sveltejs/kit';
import { validateEmail } from './accountValidation.ts';
import { isLastActiveAdmin, removeAccount } from './adminUsers.ts';
import { getDatabase, type UserRecord } from './database/index.ts';
import { verifyPassword } from './passwords.ts';
import { deleteSession } from './sessions.ts';
import type { ValidationResult } from './validation.ts';

type AccountResult = ValidationResult<string>;

async function confirmIdentity(user: UserRecord, password: string, typedEmail: string): Promise<boolean> {
	if (user.passwordHash) return verifyPassword(password, user.passwordHash);
	return typedEmail.trim().toLowerCase() === user.email;
}

export async function changeEmail(
	user: UserRecord,
	newEmailValue: string,
	password: string
): Promise<AccountResult> {
	if (!user.passwordHash) {
		return { ok: false, message: 'Set a password first. Your email comes from single sign-on.' };
	}
	if (!(await verifyPassword(password, user.passwordHash))) {
		return { ok: false, message: 'Your password is incorrect.' };
	}
	return updateEmail(user, newEmailValue);
}

export async function updateEmail(user: UserRecord, newEmailValue: string): Promise<AccountResult> {
	const newEmail = validateEmail(newEmailValue);
	if (!newEmail.ok) return newEmail;
	if (newEmail.value === user.email) return { ok: false, message: 'That is already the email address.' };

	const { users } = await getDatabase();
	if ((await users.updateEmail(user.id, newEmail.value)) === 'duplicate') {
		return { ok: false, message: 'Another account already uses that email.' };
	}
	return { ok: true, value: `The email address is now ${newEmail.value}.` };
}

export async function deleteOwnAccount(
	user: UserRecord,
	cookies: Cookies,
	confirmation: { password: string; typedEmail: string; deleteBins: boolean }
): Promise<AccountResult> {
	if (!(await confirmIdentity(user, confirmation.password, confirmation.typedEmail))) {
		return {
			ok: false,
			message: user.passwordHash ? 'Your password is incorrect.' : 'Type your email address to confirm.'
		};
	}
	if (await isLastActiveAdmin(user)) {
		return { ok: false, message: 'You are the only admin. Make someone else an admin first.' };
	}

	await deleteSession(cookies);
	await removeAccount(user, confirmation.deleteBins);
	return { ok: true, value: 'Your account has been deleted.' };
}
