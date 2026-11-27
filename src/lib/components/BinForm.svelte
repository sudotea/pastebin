<script lang="ts">
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import BinSettingsFields from './BinSettingsFields.svelte';
	import CodeEditor from './CodeEditor.svelte';
	import Icon from './Icon.svelte';
	import ImagePicker from './ImagePicker.svelte';
	import LanguagePicker from './LanguagePicker.svelte';
	import StatusMessage from './StatusMessage.svelte';
	import { codeLanguages, languages, type LanguageId } from '#lib/languages.ts';
	import { maxNameLength } from '#lib/limits.ts';
	import type { BinVisibility } from '#lib/types.ts';

	interface Props {
		initialName?: string;
		initialLanguage?: LanguageId;
		initialContent?: string;
		initialVisibility?: BinVisibility;
		currentExpiresAt?: string | null;
		isEditing?: boolean;
		isSignedIn: boolean;
		currentImageUrl?: string | null;
		submitLabel: string;
		errorMessage?: string | null;
		maxImageBytes: number;
	}

	let {
		initialName = '',
		initialLanguage = 'txt',
		initialContent = '',
		initialVisibility = 'link',
		currentExpiresAt = null,
		isEditing = false,
		isSignedIn,
		currentImageUrl = null,
		submitLabel,
		errorMessage = null,
		maxImageBytes
	}: Props = $props();

	let formElement: HTMLFormElement;
	let name = $state(untrack(() => initialName));
	let language = $state<LanguageId>(untrack(() => initialLanguage));
	let content = $state(untrack(() => initialContent));
	let pendingImage = $state.raw<File | null>(null);
	let isSubmitting = $state(false);

	let isImage = $derived(language === 'img');
	let canSwitchToImage = $derived(!isEditing);
	let languageOptions = $derived(isEditing ? codeLanguages : languages);
	let canSubmit = $derived(isImage || content.trim().length > 0);

	function findImageFile(files: FileList | undefined): File | undefined {
		return [...(files ?? [])].find((file) => file.type.startsWith('image/'));
	}

	function switchToImage(event: ClipboardEvent | DragEvent, files: FileList | undefined) {
		const imageFile = findImageFile(files);
		if (!imageFile || !canSwitchToImage || isImage) return;
		event.preventDefault();
		event.stopPropagation();
		pendingImage = imageFile;
		language = 'img';
	}

	function handleShortcut(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return;
		event.preventDefault();
		if (canSubmit && !isSubmitting) formElement.requestSubmit();
	}
</script>

<svelte:window onkeydown={handleShortcut} />

<form
	bind:this={formElement}
	method="POST"
	enctype="multipart/form-data"
	class="card space-y-4 p-4 sm:p-5"
	use:enhance={({ formData }) => {
		if (!isImage) formData.set('content', content);
		isSubmitting = true;
		return async ({ update }) => {
			await update({ reset: false });
			isSubmitting = false;
		};
	}}
>
	<div class="flex flex-col gap-3 sm:flex-row">
		<input
			type="text"
			name="name"
			class="field sm:flex-1"
			placeholder="Bin name"
			aria-label="Bin name"
			maxlength={maxNameLength}
			autocomplete="off"
			bind:value={name}
		/>

		{#if isEditing && isImage}
			<input type="hidden" name="language" value="img" />
		{:else}
			<LanguagePicker name="language" options={languageOptions} bind:value={language} />
		{/if}

		<button
			type="submit"
			class="button-primary sm:w-36"
			disabled={isSubmitting || !canSubmit}
			title="Save (Ctrl+S)"
		>
			{isSubmitting ? 'Saving...' : submitLabel}
			<Icon name="arrowRight" size={16} />
		</button>
	</div>

	<StatusMessage {errorMessage} />

	{#if isImage}
		<ImagePicker {currentImageUrl} {maxImageBytes} initialFile={pendingImage} />
	{:else}
		<div
			role="presentation"
			onpastecapture={(event) => switchToImage(event, event.clipboardData?.files)}
			ondropcapture={(event) => switchToImage(event, event.dataTransfer?.files)}
		>
			<CodeEditor bind:value={content} {language} />
		</div>
		{#if canSwitchToImage}
			<p class="text-xs text-ink-subtle">Paste or drop an image into the editor to share it instead.</p>
		{/if}
	{/if}

	<BinSettingsFields
		{isImage}
		{isSignedIn}
		{isEditing}
		{initialVisibility}
		{currentExpiresAt}
	/>
</form>
