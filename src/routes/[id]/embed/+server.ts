import { error } from '@sveltejs/kit';
import { findBinRecord, recordBinView } from '#lib/server/bins.ts';
import { renderEmbedPage, type EmbedTheme } from '#lib/server/embedPage.ts';
import type { RequestHandler } from './$types';

const embedThemes = new Set<EmbedTheme>(['light', 'dark', 'auto']);

function readTheme(url: URL): EmbedTheme {
	const theme = url.searchParams.get('theme') as EmbedTheme | null;
	return theme && embedThemes.has(theme) ? theme : 'auto';
}

export const GET: RequestHandler = async ({ params, url }) => {
	const bin = await findBinRecord(params.id);
	if (!bin || bin.visibility !== 'link' || bin.burnAfterReading) error(404, 'Bin not found');

	await recordBinView(bin.publicId);
	return new Response(renderEmbedPage(bin, url.origin, readTheme(url)), {
		headers: {
			'Content-Type': 'text/html; charset=utf-8',
			'Content-Security-Policy':
				"default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors *; base-uri 'none'; form-action 'none'",
			'Cache-Control': 'public, max-age=60'
		}
	});
};
