<script lang="ts">
	import BinList from '#lib/components/BinList.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import { binSortChoices } from '#lib/binOptions.ts';
	import { codeLanguages, languages } from '#lib/languages.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let hasFilters = $derived(data.filters.search !== '' || data.filters.language !== null);
	let languageOptions = $derived([languages.find((language) => language.id === 'img')!, ...codeLanguages]);
</script>

<PageMeta title="My bins" noIndex />

<div class="flex flex-wrap items-end justify-between gap-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">My bins</h1>
		<p class="text-ink-muted">
			{data.bins.length}
			{data.bins.length === 1 ? 'bin' : 'bins'}{hasFilters ? ' match' : ''}
		</p>
	</div>
	<a href="/" class="button-primary">
		<Icon name="plus" size={16} />
		New bin
	</a>
</div>

<form method="GET" class="card grid gap-3 p-3 sm:grid-cols-[1fr_11rem_10rem_auto]" data-sveltekit-keepfocus>
	<input
		type="search"
		name="q"
		class="field"
		placeholder="Search by name"
		aria-label="Search by name"
		value={data.filters.search}
	/>
	<select name="language" class="field" aria-label="Language">
		<option value="">All languages</option>
		{#each languageOptions as language (language.id)}
			<option value={language.id} selected={data.filters.language === language.id}>{language.label}</option>
		{/each}
	</select>
	<select name="sort" class="field" aria-label="Sort by">
		{#each binSortChoices as choice (choice.id)}
			<option value={choice.id} selected={data.filters.sort === choice.id}>{choice.label}</option>
		{/each}
	</select>
	<div class="flex gap-2">
		<button type="submit" class="button-secondary flex-1">
			<Icon name="search" size={16} />
			Filter
		</button>
		{#if hasFilters}
			<a href="/dashboard/bins" class="button-ghost">Clear</a>
		{/if}
	</div>
</form>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<BinList bins={data.bins} />
