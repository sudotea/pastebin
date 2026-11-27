import { getLanguage } from '#lib/languages.ts';
import { siteName } from '#lib/site.ts';
import type { BinRecord } from './database/index.ts';
import { highlightForEmbed, splitHighlightedLines } from './embedHighlight.ts';

export type EmbedTheme = 'light' | 'dark' | 'auto';

const lightColors = `--canvas:#f7f2e9;--bar:#efe8dc;--line:#ddd2bf;--ink:#222831;--muted:#6b6254;--gutter:#a39886;
	--keyword:#7a3e2e;--string:#4d6b35;--number:#8a5a14;--comment:#8d8475;--title:#2f5577;--attr:#6a4c8a;`;
const darkColors = `--canvas:#262c35;--bar:#2c323b;--line:#3b414a;--ink:#dfd0b8;--muted:#a59b8a;--gutter:#6b6f75;
	--keyword:#e0a58c;--string:#b5c98f;--number:#e3c07d;--comment:#7d7a74;--title:#9cc0de;--attr:#c7a8e0;`;

function themeCss(theme: EmbedTheme): string {
	if (theme === 'light') return `:root{${lightColors}}`;
	if (theme === 'dark') return `:root{${darkColors}}`;
	return `:root{${lightColors}}@media (prefers-color-scheme: dark){:root{${darkColors}}}`;
}

const baseCss = `
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:var(--canvas);color:var(--ink);font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace}
body{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:6px;overflow:hidden}
header,footer{display:flex;justify-content:space-between;gap:12px;padding:6px 12px;background:var(--bar);font-family:system-ui,sans-serif;font-size:12px;color:var(--muted)}
header{border-bottom:1px solid var(--line)}
footer{border-top:1px solid var(--line)}
header strong{color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
a{color:var(--ink)}
main{flex:1;overflow:auto}
table{border-collapse:collapse;width:100%}
td{padding:0 12px;vertical-align:top;white-space:pre}
td.number{width:1%;padding-right:8px;text-align:right;color:var(--gutter);user-select:none}
.image{display:flex;justify-content:center;padding:12px}
.image img{max-width:100%;height:auto}
.hljs-keyword,.hljs-selector-tag,.hljs-built_in,.hljs-literal{color:var(--keyword)}
.hljs-string,.hljs-regexp,.hljs-addition{color:var(--string)}
.hljs-number,.hljs-symbol,.hljs-variable{color:var(--number)}
.hljs-comment,.hljs-quote,.hljs-meta{color:var(--comment);font-style:italic}
.hljs-title,.hljs-section,.hljs-name,.hljs-type{color:var(--title)}
.hljs-attr,.hljs-attribute,.hljs-property,.hljs-selector-class{color:var(--attr)}
.hljs-deletion{color:var(--keyword)}
`;

function escapeHtml(text: string): string {
	return text
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;');
}

function codeTable(bin: BinRecord): string {
	const lines = splitHighlightedLines(highlightForEmbed(bin.content.replace(/\n$/, ''), bin.language));
	const rows = lines
		.map((line, index) => `<tr><td class="number">${index + 1}</td><td>${line || ' '}</td></tr>`)
		.join('');
	return `<table>${rows}</table>`;
}

export function renderEmbedPage(bin: BinRecord, origin: string, theme: EmbedTheme): string {
	const binUrl = `${origin}/${bin.publicId}`;
	const title = escapeHtml(bin.name);
	const body =
		bin.language === 'img'
			? `<div class="image"><img src="${origin}/${bin.publicId}/raw" alt="${title}"></div>`
			: codeTable(bin);

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<style>${themeCss(theme)}${baseCss}</style>
</head>
<body>
<header><strong>${title}</strong><span>${escapeHtml(getLanguage(bin.language).label)}</span></header>
<main>${body}</main>
<footer><a href="${binUrl}" target="_blank" rel="noopener">View on ${siteName}</a><a href="${binUrl}/raw" target="_blank" rel="noopener">Raw</a></footer>
</body>
</html>`;
}
