<script lang="ts">
	import { page } from '$app/state';

	let { totalCount, pageSize, currentPage }: { totalCount: number; pageSize: number; currentPage: number } =
		$props();

	let pageCount = $derived(Math.max(1, Math.ceil(totalCount / pageSize)));

	function pageLink(pageNumber: number): string {
		const query = new URLSearchParams(page.url.searchParams.toString());
		query.set('page', String(pageNumber));
		return `?${query}`;
	}
</script>

{#if pageCount > 1}
	<nav class="flex flex-wrap items-center justify-between gap-3 text-sm" aria-label="Pagination">
		<span class="text-ink-muted">Page {currentPage} of {pageCount} · {totalCount} total</span>
		<div class="flex gap-2">
			{#if currentPage > 1}
				<a href={pageLink(currentPage - 1)} class="button-secondary">Previous</a>
			{/if}
			{#if currentPage < pageCount}
				<a href={pageLink(currentPage + 1)} class="button-secondary">Next</a>
			{/if}
		</div>
	</nav>
{/if}
