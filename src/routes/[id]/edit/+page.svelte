<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import BinForm from '#lib/components/BinForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageMeta title="Edit {data.bin.name}" noIndex />

<div class="space-y-6">
	<div class="flex items-center justify-between gap-4">
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Edit bin</h1>
		<a href="/{data.bin.id}" class="button-ghost">Cancel</a>
	</div>

	{#key data.bin.id}
		<BinForm
			isEditing
			submitLabel="Update"
			initialName={data.bin.name}
			initialLanguage={data.bin.language}
			initialContent={data.bin.content}
			initialVisibility={data.bin.visibility}
			currentExpiresAt={data.bin.expiresAt}
			isSignedIn
			currentImageUrl={data.bin.language === 'img'
				? `/${data.bin.id}/raw?v=${encodeURIComponent(data.bin.updatedAt)}`
				: null}
			errorMessage={form?.errorMessage}
			maxImageBytes={data.siteSettings.maxImageBytes}
		/>
	{/key}
</div>
