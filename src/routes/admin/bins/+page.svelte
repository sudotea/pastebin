<script lang="ts">
	import BinList from '#lib/components/BinList.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import Pagination from '#lib/components/admin/Pagination.svelte';
	import SearchBox from '#lib/components/admin/SearchBox.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageMeta title="Bins - Admin" noIndex />

<div class="flex flex-wrap items-center justify-between gap-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">All bins</h1>
		<p class="text-ink-muted">{data.totalCount} {data.totalCount === 1 ? 'bin' : 'bins'}</p>
	</div>
	<SearchBox value={data.search} placeholder="Search by name or id" />
</div>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<BinList bins={data.bins} isEditable={false} showOwner />

<Pagination totalCount={data.totalCount} pageSize={data.pageSize} currentPage={data.currentPage} />
