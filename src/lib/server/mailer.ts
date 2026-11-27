import {
	SMTP_FROM,
	SMTP_HOST,
	SMTP_PASSWORD,
	SMTP_PORT,
	SMTP_SECURE,
	SMTP_USER
} from '$app/env/private';
import type { Transporter } from 'nodemailer';
import { siteName } from '#lib/site.ts';

interface Email {
	to: string;
	subject: string;
	text: string;
}

let transporter: Promise<Transporter> | null = null;

export function isEmailEnabled(): boolean {
	return Boolean(SMTP_HOST && SMTP_FROM);
}

function getTransporter(): Promise<Transporter> {
	transporter ??= import('nodemailer').then(({ default: nodemailer }) =>
		nodemailer.createTransport({
			host: SMTP_HOST,
			port: SMTP_PORT,
			secure: SMTP_SECURE,
			auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD ?? '' } : undefined
		})
	);
	return transporter;
}

export async function sendEmail(email: Email): Promise<void> {
	if (!isEmailEnabled()) throw new Error('Email is not configured');
	const mailTransporter = await getTransporter();
	await mailTransporter.sendMail({ from: SMTP_FROM, ...email });
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
	await sendEmail({
		to,
		subject: `Reset your ${siteName} password`,
		text: [
			'Someone asked to reset the password for your account.',
			'',
			`Open this link to choose a new password. It works once and expires in 1 hour:`,
			resetUrl,
			'',
			'If this was not you, you can ignore this email. Your password has not changed.'
		].join('\n')
	});
}
