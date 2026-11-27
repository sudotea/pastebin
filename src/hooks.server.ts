import { error, redirect } from '@sveltejs/kit';
import type { Handle, ServerInit } from '@sveltejs/kit/hooks';
import { startExpiredBinCleanup } from '#lib/server/binRemoval.ts';
import { recordRequest } from '#lib/server/metrics.ts';
import { getSessionUser } from '#lib/server/sessions.ts';

const securityHeaders = {
	'X-Content-Type-Options': 'nosniff',
	'X-Frame-Options': 'DENY',
	'Referrer-Policy': 'strict-origin-when-cross-origin',
	'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
	'Cross-Origin-Opener-Policy': 'same-origin'
};

const embeddableRoutes = new Set(['/[id]/embed']);
const passwordChangeRoutes = new Set(['/dashboard/account', '/auth/logout', '/api/page-timing', '/health']);

export const init: ServerInit = () => {
	startExpiredBinCleanup();
};

function isAdminPath(pathname: string): boolean {
	return pathname === '/admin' || pathname.startsWith('/admin/');
}

export const handle: Handle = async ({ event, resolve }) => {
	const startedAt = performance.now();
	event.locals.user = await getSessionUser(event.cookies);

	if (isAdminPath(event.url.pathname) && event.locals.user?.role !== 'admin') {
		error(404, 'Not found');
	}

	if (event.locals.user?.mustChangePassword && !passwordChangeRoutes.has(event.route.id ?? '')) {
		redirect(303, '/dashboard/account#password');
	}

	const response = await resolve(event);
	const isEmbeddable = embeddableRoutes.has(event.route.id ?? '');
	for (const [headerName, headerValue] of Object.entries(securityHeaders)) {
		if (isEmbeddable && headerName === 'X-Frame-Options') continue;
		if (!response.headers.has(headerName)) response.headers.set(headerName, headerValue);
	}
	if (event.locals.user) response.headers.set('Cache-Control', 'private, no-store');

	recordRequest(event.route.id ?? 'unmatched', performance.now() - startedAt, response.status);
	return response;
};
