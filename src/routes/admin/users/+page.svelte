<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import Pagination from '#lib/components/admin/Pagination.svelte';
	import SearchBox from '#lib/components/admin/SearchBox.svelte';
	import CreateUserForm from '#lib/components/admin/CreateUserForm.svelte';
	import UserRow from '#lib/components/admin/UserRow.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<PageMeta title="Users - Admin" noIndex />

<div class="flex flex-wrap items-center justify-between gap-4">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Users</h1>
		<p class="text-ink-muted">{data.totalCount} {data.totalCount === 1 ? 'account' : 'accounts'}</p>
	</div>
	<SearchBox value={data.search} placeholder="Search by email or name" />
</div>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<CreateUserForm />

{#if data.users.length === 0}
	<div class="card p-10 text-center text-ink-muted">No users found.</div>
{:else}
	<ul class="card divide-y divide-line">
		{#each data.users as user (user.id)}
			<UserRow {user} isCurrentAdmin={user.id === data.currentAdminId} />
		{/each}
	</ul>
{/if}

<Pagination totalCount={data.totalCount} pageSize={data.pageSize} currentPage={data.currentPage} />
