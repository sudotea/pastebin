export const languages = [
	{ id: 'txt', label: 'Text' },
	{ id: 'img', label: 'Image' },
	{ id: 'html', label: 'HTML' },
	{ id: 'css', label: 'CSS' },
	{ id: 'js', label: 'JavaScript' },
	{ id: 'ts', label: 'TypeScript' },
	{ id: 'jsx', label: 'JSX' },
	{ id: 'tsx', label: 'TSX' },
	{ id: 'java', label: 'Java' },
	{ id: 'kt', label: 'Kotlin' },
	{ id: 'groovy', label: 'Groovy' },
	{ id: 'scala', label: 'Scala' },
	{ id: 'cs', label: 'C#' },
	{ id: 'php', label: 'PHP' },
	{ id: 'py', label: 'Python' },
	{ id: 'rb', label: 'Ruby' },
	{ id: 'perl', label: 'Perl' },
	{ id: 'lua', label: 'Lua' },
	{ id: 'r', label: 'R' },
	{ id: 'julia', label: 'Julia' },
	{ id: 'c', label: 'C' },
	{ id: 'cpp', label: 'C++' },
	{ id: 'objc', label: 'Objective-C' },
	{ id: 'go', label: 'Go' },
	{ id: 'rust', label: 'Rust' },
	{ id: 'swift', label: 'Swift' },
	{ id: 'dart', label: 'Dart' },
	{ id: 'hs', label: 'Haskell' },
	{ id: 'clj', label: 'Clojure' },
	{ id: 'sh', label: 'Shell' },
	{ id: 'ps1', label: 'PowerShell' },
	{ id: 'sass', label: 'Sass' },
	{ id: 'less', label: 'Less' },
	{ id: 'md', label: 'Markdown' },
	{ id: 'tex', label: 'LaTeX' },
	{ id: 'typ', label: 'Typst' },
	{ id: 'json', label: 'JSON' },
	{ id: 'yaml', label: 'YAML' },
	{ id: 'toml', label: 'TOML' },
	{ id: 'ini', label: 'INI' },
	{ id: 'xml', label: 'XML' },
	{ id: 'sql', label: 'SQL' },
	{ id: 'graphql', label: 'GraphQL' },
	{ id: 'proto', label: 'Protobuf' },
	{ id: 'docker', label: 'Dockerfile' },
	{ id: 'nginx', label: 'Nginx' },
	{ id: 'cmake', label: 'CMake' },
	{ id: 'diff', label: 'Diff' },
	{ id: 'vue', label: 'Vue' },
	{ id: 'svelte', label: 'Svelte' },
	{ id: 'ang', label: 'Angular' }
] as const;

export type LanguageId = (typeof languages)[number]['id'];

export const codeLanguages = languages.filter((language) => language.id !== 'img');

const languageIds = new Set<string>(languages.map((language) => language.id));

export function isLanguageId(value: unknown): value is LanguageId {
	return typeof value === 'string' && languageIds.has(value);
}

export function getLanguage(id: LanguageId) {
	return languages.find((language) => language.id === id) ?? languages[0];
}
