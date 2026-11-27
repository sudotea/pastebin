import { getDatabase, type UserRecord } from './database/index.ts';
import { hashPassword, simulatePasswordCheck, verifyPassword } from './passwords.ts';
import { getSettings } from './settings.ts';

export type UserResult = { ok: true; user: UserRecord } | { ok: false; message: string };

interface AccountDetails {
	email: string;
	name: string;
	passwordHash: string | null;
	singleSignOnId: string | null;
}

interface SingleSignOnProfile {
	singleSignOnId: string;
	email: string;
	emailVerified: boolean;
	name: string;
}

const firstAdminCounterId = 'firstAdmin';

export function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export async function hasAnyUsers(): Promise<boolean> {
	const { users } = await getDatabase();
	return (await users.count()) > 0;
}

export async function isRegistrationOpen(): Promise<boolean> {
	const settings = await getSettings();
	return settings.registrationEnabled || !(await hasAnyUsers());
}

async function createUser(details: AccountDetails): Promise<UserResult> {
	if (!(await isRegistrationOpen())) {
		return { ok: false, message: 'Registration is currently disabled.' };
	}

	const { users, counters } = await getDatabase();
	const isFirstAdmin = await counters.claim(firstAdminCounterId);
	const now = new Date();

	try {
		const { result, user } = await users.insert({
			...details,
			role: isFirstAdmin ? 'admin' : 'user',
			disabled: false,
			mustChangePassword: false,
			createdAt: now,
			lastLoginAt: now
		});
		if (result === 'inserted' && user) return { ok: true, user };

		if (isFirstAdmin) await counters.release(firstAdminCounterId);
		return { ok: false, message: 'An account with this email already exists.' };
	} catch (error) {
		if (isFirstAdmin) await counters.release(firstAdminCounterId);
		throw error;
	}
}

export async function registerLocalUser(email: string, name: string, password: string) {
	return createUser({
		email: normalizeEmail(email),
		name,
		passwordHash: await hashPassword(password),
		singleSignOnId: null
	});
}

async function recordLogin(userId: string) {
	const { users } = await getDatabase();
	await users.update(userId, { lastLoginAt: new Date() });
}

export async function authenticateLocalUser(email: string, password: string): Promise<UserResult> {
	const { users } = await getDatabase();
	const user = await users.findByEmail(normalizeEmail(email));
	const failure = { ok: false, message: 'Incorrect email or password.' } as const;

	if (!user?.passwordHash) {
		await simulatePasswordCheck(password);
		return failure;
	}
	if (!(await verifyPassword(password, user.passwordHash))) return failure;
	if (user.disabled) return { ok: false, message: 'This account has been disabled.' };

	await recordLogin(user.id);
	return { ok: true, user };
}

async function linkExistingAccount(profile: SingleSignOnProfile, email: string): Promise<UserResult | null> {
	const { users } = await getDatabase();
	const userWithEmail = await users.findByEmail(email);
	if (!userWithEmail) return null;

	if (!profile.emailVerified || userWithEmail.singleSignOnId) {
		return {
			ok: false,
			message: 'An account with this email already exists. Sign in with your password instead.'
		};
	}
	await users.update(userWithEmail.id, { singleSignOnId: profile.singleSignOnId });
	return { ok: true, user: userWithEmail };
}

export async function findOrCreateSingleSignOnUser(profile: SingleSignOnProfile): Promise<UserResult> {
	const { users } = await getDatabase();
	const email = normalizeEmail(profile.email);

	let user = await users.findBySingleSignOnId(profile.singleSignOnId);
	if (!user) {
		const linked = await linkExistingAccount(profile, email);
		if (linked && !linked.ok) return linked;
		user = linked?.user ?? null;
	}

	if (!user) {
		return createUser({
			email,
			name: profile.name,
			passwordHash: null,
			singleSignOnId: profile.singleSignOnId
		});
	}

	if (user.disabled) return { ok: false, message: 'This account has been disabled.' };
	await recordLogin(user.id);
	return { ok: true, user };
}

export async function findUserById(userId: string): Promise<UserRecord | null> {
	const { users } = await getDatabase();
	return users.findById(userId);
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
	const { users } = await getDatabase();
	return users.findByEmail(normalizeEmail(email));
}

export async function updateProfileName(userId: string, name: string) {
	const { users } = await getDatabase();
	await users.update(userId, { name });
}

export async function setPassword(userId: string, password: string, mustChangePassword = false) {
	const { users } = await getDatabase();
	await users.update(userId, { passwordHash: await hashPassword(password), mustChangePassword });
}
