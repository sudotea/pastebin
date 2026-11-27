import { StateEffect, StateField, type Extension } from '@codemirror/state';
import { Decoration, EditorView, lineNumbers, type DecorationSet } from '@codemirror/view';

const setHighlightedLine = StateEffect.define<number | null>();

const highlightedLineDecoration = Decoration.line({ class: 'cm-linked-line' });

const highlightedLineField = StateField.define<DecorationSet>({
	create: () => Decoration.none,
	update(decorations, transaction) {
		for (const effect of transaction.effects) {
			if (!effect.is(setHighlightedLine)) continue;
			const lineNumber = effect.value;
			if (lineNumber === null || lineNumber < 1 || lineNumber > transaction.state.doc.lines) {
				return Decoration.none;
			}
			const line = transaction.state.doc.line(lineNumber);
			return Decoration.set([highlightedLineDecoration.range(line.from)]);
		}
		return decorations.map(transaction.changes);
	},
	provide: (field) => EditorView.decorations.from(field)
});

export function linkableLineNumbers(onLineClick: (lineNumber: number) => void): Extension {
	return [
		highlightedLineField,
		lineNumbers({
			domEventHandlers: {
				click(view, line) {
					onLineClick(view.state.doc.lineAt(line.from).number);
					return true;
				}
			}
		}),
		EditorView.theme({
			'.cm-lineNumbers .cm-gutterElement': { cursor: 'pointer' },
			'.cm-linked-line': { backgroundColor: 'var(--surface-raised)' }
		})
	];
}

export function highlightLine(view: EditorView, lineNumber: number | null) {
	view.dispatch({ effects: setHighlightedLine.of(lineNumber) });
	if (lineNumber === null || lineNumber > view.state.doc.lines) return;
	view.dispatch({
		effects: EditorView.scrollIntoView(view.state.doc.line(lineNumber).from, { y: 'center' })
	});
}
