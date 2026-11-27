import type { Extension } from '@codemirror/state';
import type { LanguageId } from '#lib/languages.ts';
import { legacyLanguageLoaders } from './legacyLanguages.ts';

type LanguageLoader = () => Promise<Extension>;

const languageLoaders: Partial<Record<LanguageId, LanguageLoader>> = {
	html: () => import('@codemirror/lang-html').then((module) => module.html()),
	css: () => import('@codemirror/lang-css').then((module) => module.css()),
	js: () => import('@codemirror/lang-javascript').then((module) => module.javascript()),
	ts: () =>
		import('@codemirror/lang-javascript').then((module) => module.javascript({ typescript: true })),
	jsx: () => import('@codemirror/lang-javascript').then((module) => module.javascript({ jsx: true })),
	tsx: () =>
		import('@codemirror/lang-javascript').then((module) =>
			module.javascript({ jsx: true, typescript: true })
		),
	go: () => import('@codemirror/lang-go').then((module) => module.go()),
	yaml: () => import('@codemirror/lang-yaml').then((module) => module.yaml()),
	java: () => import('@codemirror/lang-java').then((module) => module.java()),
	php: () => import('@codemirror/lang-php').then((module) => module.php()),
	py: () => import('@codemirror/lang-python').then((module) => module.python()),
	c: () => import('@codemirror/lang-cpp').then((module) => module.cpp()),
	cpp: () => import('@codemirror/lang-cpp').then((module) => module.cpp()),
	rust: () => import('@codemirror/lang-rust').then((module) => module.rust()),
	sass: () => import('@codemirror/lang-sass').then((module) => module.sass()),
	md: () => import('@codemirror/lang-markdown').then((module) => module.markdown()),
	json: () => import('@codemirror/lang-json').then((module) => module.json()),
	xml: () => import('@codemirror/lang-xml').then((module) => module.xml()),
	sql: () => import('@codemirror/lang-sql').then((module) => module.sql()),
	vue: () => import('@codemirror/lang-vue').then((module) => module.vue()),
	svelte: () => import('@replit/codemirror-lang-svelte').then((module) => module.svelte()),
	ang: () => import('@codemirror/lang-angular').then((module) => module.angular()),
	graphql: () => import('cm6-graphql').then((module) => module.graphql()),
	...legacyLanguageLoaders
};

const loadedLanguages = new Map<LanguageId, Promise<Extension>>();

export function loadLanguageSupport(languageId: LanguageId): Promise<Extension> {
	const loader = languageLoaders[languageId];
	if (!loader) return Promise.resolve([]);

	let languageSupport = loadedLanguages.get(languageId);
	if (!languageSupport) {
		languageSupport = loader().catch((loadError) => {
			loadedLanguages.delete(languageId);
			throw loadError;
		});
		loadedLanguages.set(languageId, languageSupport);
	}
	return languageSupport;
}
