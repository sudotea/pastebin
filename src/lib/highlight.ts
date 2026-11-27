import highlighter from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';

export type SnippetLanguage = 'bash' | 'javascript' | 'json' | 'python' | 'text';

export interface CodeSample {
	label: string;
	language: SnippetLanguage;
	code: string;
}

highlighter.registerLanguage('bash', bash);
highlighter.registerLanguage('javascript', javascript);
highlighter.registerLanguage('json', json);
highlighter.registerLanguage('python', python);

function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

export function highlightSnippet(code: string, language: SnippetLanguage): string {
	if (language === 'text') return escapeHtml(code);
	return highlighter.highlight(code, { language, ignoreIllegals: true }).value;
}
