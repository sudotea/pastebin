import type { StreamParser } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import type { LanguageId } from '#lib/languages.ts';

type LanguageLoader = () => Promise<Extension>;

async function streamLanguage<State>(loadParser: () => Promise<StreamParser<State>>): Promise<Extension> {
	const [{ StreamLanguage }, parser] = await Promise.all([
		import('@codemirror/language'),
		loadParser()
	]);
	return StreamLanguage.define(parser);
}

export const legacyLanguageLoaders: Partial<Record<LanguageId, LanguageLoader>> = {
	kt: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/clike').then((mode) => mode.kotlin)),
	scala: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/clike').then((mode) => mode.scala)),
	cs: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/clike').then((mode) => mode.csharp)),
	dart: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/clike').then((mode) => mode.dart)),
	objc: () =>
		streamLanguage(() => import('@codemirror/legacy-modes/mode/clike').then((mode) => mode.objectiveC)),
	groovy: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/groovy').then((mode) => mode.groovy)),
	rb: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/ruby').then((mode) => mode.ruby)),
	perl: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/perl').then((mode) => mode.perl)),
	lua: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/lua').then((mode) => mode.lua)),
	r: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/r').then((mode) => mode.r)),
	julia: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/julia').then((mode) => mode.julia)),
	swift: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/swift').then((mode) => mode.swift)),
	hs: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/haskell').then((mode) => mode.haskell)),
	clj: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/clojure').then((mode) => mode.clojure)),
	sh: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/shell').then((mode) => mode.shell)),
	ps1: () =>
		streamLanguage(() => import('@codemirror/legacy-modes/mode/powershell').then((mode) => mode.powerShell)),
	less: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/css').then((mode) => mode.less)),
	typ: () => streamLanguage(() => import('./typstMode.ts').then((mode) => mode.typst)),
	tex: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/stex').then((mode) => mode.stex)),
	toml: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/toml').then((mode) => mode.toml)),
	ini: () =>
		streamLanguage(() => import('@codemirror/legacy-modes/mode/properties').then((mode) => mode.properties)),
	proto: () =>
		streamLanguage(() => import('@codemirror/legacy-modes/mode/protobuf').then((mode) => mode.protobuf)),
	docker: () =>
		streamLanguage(() => import('@codemirror/legacy-modes/mode/dockerfile').then((mode) => mode.dockerFile)),
	nginx: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/nginx').then((mode) => mode.nginx)),
	cmake: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/cmake').then((mode) => mode.cmake)),
	diff: () => streamLanguage(() => import('@codemirror/legacy-modes/mode/diff').then((mode) => mode.diff))
};
