<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import StatusMessage from './StatusMessage.svelte';
	import { allowedImageTypes, formatBytes } from '#lib/limits.ts';

	let {
		currentImageUrl = null,
		maxImageBytes,
		initialFile = null
	}: { currentImageUrl?: string | null; maxImageBytes: number; initialFile?: File | null } = $props();

	let fileInput: HTMLInputElement;
	let previewUrl = $state<string | null>(null);
	let errorMessage = $state('');
	let isDragging = $state(false);

	let shownImageUrl = $derived(previewUrl ?? currentImageUrl);

	function showPreview(file: File | undefined) {
		errorMessage = '';
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = null;
		if (!file) return;

		if (!(allowedImageTypes as readonly string[]).includes(file.type)) {
			errorMessage = 'Only PNG, JPEG, GIF and WebP images are allowed.';
			fileInput.value = '';
			return;
		}
		if (file.size > maxImageBytes) {
			errorMessage = `The image is too large. The limit is ${formatBytes(maxImageBytes)}.`;
			fileInput.value = '';
			return;
		}
		previewUrl = URL.createObjectURL(file);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		isDragging = false;
		const droppedFile = event.dataTransfer?.files[0];
		if (droppedFile) useFile(droppedFile);
	}

	function useFile(file: File) {
		const transfer = new DataTransfer();
		transfer.items.add(file);
		fileInput.files = transfer.files;
		showPreview(file);
	}

	onMount(() => {
		if (initialFile) useFile(initialFile);
	});

	onDestroy(() => {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
	});
</script>

<svelte:window
	onpaste={(event) => {
		const pastedImage = [...(event.clipboardData?.files ?? [])].find((file) => file.type.startsWith('image/'));
		if (!pastedImage) return;
		event.preventDefault();
		useFile(pastedImage);
	}}
/>

<label
	class="flex min-h-72 cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed p-6 text-center transition {isDragging
		? 'border-focus bg-focus/10'
		: 'border-line-strong hover:border-focus'}"
	ondragover={(event) => {
		event.preventDefault();
		isDragging = true;
	}}
	ondragleave={() => (isDragging = false)}
	ondrop={handleDrop}
>
	{#if shownImageUrl}
		<img src={shownImageUrl} alt="Selected upload preview" class="max-h-96 rounded-lg object-contain" />
		<span class="text-sm text-ink-muted">Click or drop to replace</span>
	{:else}
		<span class="text-ink-subtle"><Icon name="upload" size={32} /></span>
		<span class="font-medium">Click to choose an image or drop it here</span>
		<span class="text-sm text-ink-muted">PNG, JPEG, GIF or WebP up to {formatBytes(maxImageBytes)}</span>
	{/if}
	<input
		bind:this={fileInput}
		type="file"
		name="image"
		accept={allowedImageTypes.join(',')}
		class="sr-only"
		onchange={(event) => showPreview(event.currentTarget.files?.[0])}
	/>
</label>

{#if errorMessage}
	<div class="mt-2"><StatusMessage {errorMessage} /></div>
{/if}
