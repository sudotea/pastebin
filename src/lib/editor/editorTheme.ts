import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

const editorStyles = EditorView.theme({
	'&': {
		color: 'var(--code-ink)',
		backgroundColor: 'var(--code-background)',
		fontSize: '14px'
	},
	'&.cm-focused': { outline: 'none' },
	'.cm-scroller': { fontFamily: 'var(--font-mono)', minHeight: '18rem', maxHeight: '70vh' },
	'.cm-content': { padding: '0.75rem 0', caretColor: 'var(--accent-text)' },
	'.cm-cursor, .cm-dropCursor': { borderLeftColor: 'var(--accent-text)' },
	'&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
		{ backgroundColor: 'var(--code-selection)' },
	'.cm-gutters': {
		backgroundColor: 'var(--code-background)',
		color: 'var(--code-gutter)',
		border: 'none',
		borderRight: '1px solid var(--line)'
	},
	'.cm-activeLine': { backgroundColor: 'var(--code-active-line)' },
	'.cm-activeLineGutter': { backgroundColor: 'var(--code-active-line)', color: 'var(--ink-muted)' },
	'.cm-lineNumbers .cm-gutterElement': { padding: '0 0.75rem 0 1rem' },
	'.cm-foldPlaceholder': {
		backgroundColor: 'transparent',
		border: 'none',
		color: 'var(--ink-subtle)'
	},
	'.cm-selectionMatch': { backgroundColor: 'var(--code-selection)' },
	'&.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--code-selection)', outline: 'none' },
	'.cm-searchMatch': { backgroundColor: 'rgb(245 194 107 / 0.3)' },
	'.cm-panels': {
		backgroundColor: 'var(--surface)',
		color: 'var(--ink)',
		borderColor: 'var(--line)'
	},
	'.cm-panels.cm-panels-top': { borderBottom: '1px solid var(--line)' },
	'.cm-panels.cm-panels-bottom': { borderTop: '1px solid var(--line)' },
	'.cm-textfield': {
		backgroundColor: 'var(--canvas)',
		color: 'var(--ink)',
		border: '1px solid var(--line)',
		borderRadius: '4px'
	},
	'.cm-button': {
		backgroundImage: 'none',
		backgroundColor: 'var(--surface-raised)',
		color: 'var(--ink)',
		border: '1px solid var(--line)',
		borderRadius: '4px'
	},
	'.cm-tooltip': {
		backgroundColor: 'var(--surface)',
		color: 'var(--ink)',
		border: '1px solid var(--line)',
		borderRadius: '6px'
	},
	'.cm-tooltip-autocomplete > ul > li[aria-selected]': {
		backgroundColor: 'var(--accent)',
		color: 'var(--accent-ink)'
	}
});

const syntaxColors = HighlightStyle.define([
	{ tag: [tags.keyword, tags.controlKeyword, tags.moduleKeyword], color: 'var(--syntax-keyword)' },
	{
		tag: [tags.name, tags.deleted, tags.character, tags.propertyName, tags.macroName],
		color: 'var(--syntax-name)'
	},
	{ tag: [tags.function(tags.variableName), tags.labelName], color: 'var(--syntax-function)' },
	{ tag: [tags.color, tags.constant(tags.name), tags.standard(tags.name)], color: 'var(--syntax-constant)' },
	{ tag: [tags.definition(tags.name), tags.separator], color: 'var(--code-ink)' },
	{
		tag: [
			tags.typeName,
			tags.className,
			tags.number,
			tags.changed,
			tags.annotation,
			tags.modifier,
			tags.self,
			tags.namespace
		],
		color: 'var(--syntax-type)'
	},
	{
		tag: [tags.operator, tags.operatorKeyword, tags.url, tags.escape, tags.regexp, tags.special(tags.string)],
		color: 'var(--syntax-operator)'
	},
	{ tag: [tags.meta, tags.comment], color: 'var(--syntax-comment)', fontStyle: 'italic' },
	{ tag: tags.strong, fontWeight: 'bold' },
	{ tag: tags.emphasis, fontStyle: 'italic' },
	{ tag: tags.strikethrough, textDecoration: 'line-through' },
	{ tag: tags.link, color: 'var(--syntax-function)', textDecoration: 'underline' },
	{ tag: tags.heading, fontWeight: 'bold', color: 'var(--syntax-heading)' },
	{ tag: [tags.atom, tags.bool, tags.special(tags.variableName)], color: 'var(--syntax-constant)' },
	{ tag: [tags.processingInstruction, tags.string, tags.inserted], color: 'var(--syntax-string)' },
	{ tag: tags.invalid, color: '#ef4444' }
]);

export const editorTheme = [editorStyles, syntaxHighlighting(syntaxColors)];
