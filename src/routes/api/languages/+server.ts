import { json } from '@sveltejs/kit';
import { codeLanguages } from '#lib/languages.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = () => {
	return json(
		{ languages: codeLanguages.map((language) => ({ id: language.id, label: language.label })) },
		{ headers: { 'Cache-Control': 'public, max-age=3600' } }
	);
};
