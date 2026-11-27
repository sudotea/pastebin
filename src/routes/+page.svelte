<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import BinForm from '#lib/components/BinForm.svelte';
	import { codeLanguages } from '#lib/languages.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageMeta description="Paste code or upload an image, save it, and share the link. Syntax highlighting for {codeLanguages.length} languages." />

<div class="space-y-8">
	<header class="flex flex-col items-center gap-4 text-center">
		<img
			src="/BinChan.png"
			alt="BinChan"
			class="w-32 sm:w-40"
			width="160"
			height="160"
		/>
		<h1 class="text-4xl font-bold tracking-tight sm:text-5xl">Paste Away!</h1>
		<p class="max-w-xl text-ink-muted">
			Paste your code or upload an image, save it, and share the link.
			{#if !data.user}
				<a href="/login" class="link">Sign in</a> to manage your
				bins later.
			{/if}
		</p>
	</header>

	{#key data.copySource}
		<BinForm
			submitLabel="Save"
			initialName={data.copySource?.name}
			initialLanguage={data.copySource?.language}
			initialContent={data.copySource?.content}
			isSignedIn={data.user !== null}
			errorMessage={form?.errorMessage}
			maxImageBytes={data.siteSettings.maxImageBytes}
		/>
	{/key}
</div>
