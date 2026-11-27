import highlighter from 'highlight.js';
import type { LanguageId } from '#lib/languages.ts';

const highlightNames: Partial<Record<LanguageId, string>> = {
	html: 'xml',
	vue: 'xml',
	svelte: 'xml',
	ang: 'typescript',
	js: 'javascript',
	jsx: 'javascript',
	ts: 'typescript',
	tsx: 'typescript',
	py: 'python',
	rb: 'ruby',
	kt: 'kotlin',
	cs: 'csharp',
	objc: 'objectivec',
	hs: 'haskell',
	clj: 'clojure',
	sh: 'bash',
	ps1: 'powershell',
	sass: 'scss',
	md: 'markdown',
	tex: 'latex',
	proto: 'protobuf',
	docker: 'dockerfile',
	graphql: 'graphql'
};

function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

export function highlightForEmbed(code: string, languageId: LanguageId): string {
	const languageName = highlightNames[languageId] ?? languageId;
	if (languageId === 'txt' || !highlighter.getLanguage(languageName)) return escapeHtml(code);
	return highlighter.highlight(code, { language: languageName, ignoreIllegals: true }).value;
}

export function splitHighlightedLines(highlightedHtml: string): string[] {
	const lines: string[] = [];
	const openTags: string[] = [];
	for (const rawLine of highlightedHtml.split('\n')) {
		const line = openTags.join('') + rawLine;
		for (const tag of rawLine.matchAll(/<span[^>]*>|<\/span>/g)) {
			if (tag[0] === '</span>') openTags.pop();
			else openTags.push(tag[0]);
		}
		lines.push(line + '</span>'.repeat(openTags.length));
	}
	return lines;
}
