<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import type { LanguageId } from '#lib/languages.ts';

	type Editor = ReturnType<typeof import('#lib/editor/createEditor.ts').createEditor>;

	let {
		value = $bindable(''),
		language,
		readOnly = false,
		linkableLines = false
	}: { value?: string; language: LanguageId; readOnly?: boolean; linkableLines?: boolean } =
		$props();

	function readLineFromHash(): number | null {
		const match = /^#L(\d+)$/.exec(window.location.hash);
		return match ? Number(match[1]) : null;
	}

	function linkToLine(lineNumber: number) {
		replaceState(`#L${lineNumber}`, page.state);
		editor?.highlightLine(lineNumber);
	}

	let container: HTMLDivElement;
	let editor = $state.raw<Editor | null>(null);

	onMount(() => {
		let isDestroyed = false;

		import('#lib/editor/createEditor.ts').then(({ createEditor }) => {
			if (isDestroyed) return;
			editor = createEditor({
				parent: container,
				code: value,
				readOnly,
				onChange: (code) => (value = code),
				onLineClick: linkableLines ? linkToLine : undefined
			});
			if (linkableLines) editor.highlightLine(readLineFromHash());
		});

		function handleHashChange() {
			if (linkableLines) editor?.highlightLine(readLineFromHash());
		}
		window.addEventListener('hashchange', handleHashChange);

		return () => {
			isDestroyed = true;
			window.removeEventListener('hashchange', handleHashChange);
			editor?.destroy();
		};
	});

	$effect(() => {
		editor?.setLanguage(language);
	});

	$effect(() => {
		editor?.setCode(value);
	});
</script>

<div class="min-h-72 overflow-hidden rounded-md border border-line-strong bg-code">
	<div bind:this={container}></div>
	{#if !editor}
		<pre
			class="max-h-[70vh] min-h-72 overflow-auto p-4 font-mono text-sm whitespace-pre-wrap text-code-ink">{value}</pre>
	{/if}
</div>
