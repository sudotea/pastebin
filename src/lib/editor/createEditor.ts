import { basicSetup, minimalSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers } from '@codemirror/view';
import { padToMinimumLines } from '#lib/content.ts';
import { editorTheme } from './editorTheme.ts';
import { highlightLine, linkableLineNumbers } from './lineHighlight.ts';
import { loadLanguageSupport } from './languageSupport.ts';
import type { LanguageId } from '#lib/languages.ts';

interface EditorOptions {
	parent: HTMLElement;
	code: string;
	readOnly: boolean;
	onChange: (code: string) => void;
	onLineClick?: (lineNumber: number) => void;
}

export function createEditor(options: EditorOptions) {
	const languageCompartment = new Compartment();
	let latestLanguageRequest = 0;

	const setupExtensions = options.readOnly
		? [
				minimalSetup,
				options.onLineClick ? linkableLineNumbers(options.onLineClick) : lineNumbers(),
				EditorState.readOnly.of(true),
				EditorView.editable.of(false)
			]
		: [basicSetup, keymap.of([indentWithTab])];

	const view = new EditorView({
		parent: options.parent,
		state: EditorState.create({
			doc: padToMinimumLines(options.code),
			extensions: [
				setupExtensions,
				editorTheme,
				EditorView.lineWrapping,
				languageCompartment.of([]),
				EditorView.updateListener.of((update) => {
					if (update.docChanged) options.onChange(update.state.doc.toString());
				})
			]
		})
	});

	async function setLanguage(languageId: LanguageId) {
		const requestNumber = ++latestLanguageRequest;
		const languageSupport = await loadLanguageSupport(languageId);
		if (requestNumber !== latestLanguageRequest) return;
		view.dispatch({ effects: languageCompartment.reconfigure(languageSupport) });
	}

	function setCode(code: string) {
		const currentCode = view.state.doc.toString();
		const paddedCode = padToMinimumLines(code);
		if (code === currentCode || paddedCode === currentCode) return;
		view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: paddedCode } });
	}

	return {
		setLanguage,
		setCode,
		highlightLine: (lineNumber: number | null) => highlightLine(view, lineNumber),
		destroy: () => view.destroy()
	};
}
