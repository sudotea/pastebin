<script lang="ts">
	import SessionsSection from '#lib/components/account/SessionsSection.svelte';
	import UserAccessPanel from '#lib/components/admin/user/UserAccessPanel.svelte';
	import UserPasswordPanel from '#lib/components/admin/user/UserPasswordPanel.svelte';
	import UserProfilePanel from '#lib/components/admin/user/UserProfilePanel.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let user = $derived(data.user);
	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
</script>

<PageMeta title="{user.name} - Admin" noIndex />

<a href="/admin/users" class="link inline-flex items-center gap-1 text-sm">
	<span class="rotate-180"><Icon name="arrowRight" size={14} /></span>
	All users
</a>

<div class="flex flex-wrap items-center gap-4">
	<span class="flex size-12 items-center justify-center rounded-md bg-accent text-lg font-bold text-accent-ink" aria-hidden="true">
		{user.name.charAt(0).toUpperCase()}
	</span>
	<div class="min-w-0">
		<h1 class="truncate text-2xl font-bold tracking-tight">{user.name}</h1>
		<p class="text-sm text-ink-muted">
			{user.email} · {user.role === 'admin' ? 'Admin' : 'Member'}{user.disabled ? ' · Disabled' : ''} · joined
			{dateFormatter.format(new Date(user.createdAt))} · {user.binCount} bins
		</p>
	</div>
</div>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

{#if data.isSelf}
	<div class="card p-5 text-sm text-ink-muted">
		This is your account. Manage it from your <a href="/dashboard/account" class="link">account page</a>.
	</div>
{:else}
	<div class="grid gap-6 xl:grid-cols-2">
		<div class="space-y-6">
			<UserPasswordPanel {user} isEmailEnabled={data.isEmailEnabled} resetLink={form?.resetLink} />
			<UserProfilePanel {user} />
		</div>
		<div class="space-y-6">
			<SessionsSection sessions={data.sessions} signOutOthersAction={null} />
			<UserAccessPanel {user} apiKeyCount={data.apiKeyCount} />
		</div>
	</div>
{/if}
