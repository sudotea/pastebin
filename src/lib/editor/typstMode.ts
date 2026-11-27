import type { StringStream, StreamParser } from '@codemirror/language';

interface TypstState {
	inBlockComment: boolean;
	inMath: boolean;
	inRawBlock: boolean;
}

const typstKeywords = new Set([
	'let',
	'set',
	'show',
	'if',
	'else',
	'for',
	'in',
	'while',
	'break',
	'continue',
	'return',
	'import',
	'include',
	'none',
	'auto',
	'true',
	'false',
	'context',
	'and',
	'or',
	'not'
]);

function readBlockComment(stream: StringStream, state: TypstState): string {
	state.inBlockComment = !stream.skipTo('*/');
	if (state.inBlockComment) stream.skipToEnd();
	else stream.match('*/');
	return 'comment';
}

function readRawBlock(stream: StringStream, state: TypstState): string {
	state.inRawBlock = !stream.skipTo('```');
	if (state.inRawBlock) stream.skipToEnd();
	else stream.match('```');
	return 'monospace';
}

function readCodeExpression(stream: StringStream): string {
	if (stream.match(/^[A-Za-z_][\w-]*/)) {
		return typstKeywords.has(stream.current().slice(1)) ? 'keyword' : 'variableName';
	}
	return 'meta';
}

export const typst: StreamParser<TypstState> = {
	name: 'typst',
	startState: () => ({ inBlockComment: false, inMath: false, inRawBlock: false }),

	token(stream, state) {
		if (state.inBlockComment) return readBlockComment(stream, state);
		if (state.inRawBlock) return readRawBlock(stream, state);

		if (stream.match('//')) {
			stream.skipToEnd();
			return 'comment';
		}
		if (stream.match('/*')) return readBlockComment(stream, state);
		if (stream.match('```')) return readRawBlock(stream, state);

		if (state.inMath) {
			if (stream.eat('$')) {
				state.inMath = false;
				return 'keyword';
			}
			if (stream.match(/^[A-Za-z]+/)) return 'variableName';
			if (stream.match(/^\d+(\.\d+)?/)) return 'number';
			stream.next();
			return 'operator';
		}

		if (stream.sol() && stream.match(/^\s*=+\s.*/)) return 'heading';
		if (stream.eat('$')) {
			state.inMath = true;
			return 'keyword';
		}
		if (stream.eat('#')) return readCodeExpression(stream);
		if (stream.match(/^"(?:[^"\\]|\\.)*"?/)) return 'string';
		if (stream.match(/^`[^`]*`?/)) return 'monospace';
		if (stream.match(/^<[\w:.-]+>/)) return 'labelName';
		if (stream.match(/^@[\w:.-]+/)) return 'link';
		if (stream.match(/^\*[^*\n]+\*/)) return 'strong';
		if (stream.match(/^_[^_\n]+_/)) return 'emphasis';
		if (stream.match(/^\d+(\.\d+)?(pt|mm|cm|in|em|fr|%|deg|rad)?\b/)) return 'number';
		if (stream.sol() && stream.match(/^\s*([-+]|\d+\.)\s/)) return 'list';

		stream.next();
		return null;
	},

	blankLine(state) {
		if (!state.inBlockComment && !state.inRawBlock) state.inMath = false;
	},

	languageData: { commentTokens: { line: '//', block: { open: '/*', close: '*/' } } }
};
