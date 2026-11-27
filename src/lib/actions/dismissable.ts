export function dismissable(element: HTMLElement, onDismiss: () => void) {
	let dismiss = onDismiss;

	function handlePointerDown(event: PointerEvent) {
		if (!element.contains(event.target as Node)) dismiss();
	}

	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Escape') dismiss();
	}

	document.addEventListener('pointerdown', handlePointerDown);
	document.addEventListener('keydown', handleKeyDown);

	return {
		update(newOnDismiss: () => void) {
			dismiss = newOnDismiss;
		},
		destroy() {
			document.removeEventListener('pointerdown', handlePointerDown);
			document.removeEventListener('keydown', handleKeyDown);
		}
	};
}
