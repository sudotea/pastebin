export const minimumEditorLines = 14;

export function padToMinimumLines(code: string): string {
	const lineCount = code.split('\n').length;
	if (lineCount >= minimumEditorLines) return code;
	return code + '\n'.repeat(minimumEditorLines - lineCount);
}

export function trimTrailingLines(code: string): string {
	return `${code.trimEnd()}\n`;
}
