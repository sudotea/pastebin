<script lang="ts">
	import Icon from '../Icon.svelte';
	import type { AdminUserSummary } from '#lib/types.ts';

	let { user, isCurrentAdmin }: { user: AdminUserSummary; isCurrentAdmin: boolean } = $props();

	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
</script>

<li class="flex flex-wrap items-center gap-3 p-4">
	<span
		class="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-raised text-sm font-bold"
		aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span
	>
	<div class="min-w-0 flex-1">
		<div class="flex flex-wrap items-center gap-2">
			<a href="/admin/users/{user.id}" class="truncate font-medium hover:text-accent-text">{user.name}</a>
			{#if user.role === 'admin'}
				<span class="rounded bg-focus/25 px-2 py-0.5 text-xs font-medium text-ink">Admin</span>
			{/if}
			{#if user.disabled}
				<span class="rounded border border-red-600/30 bg-red-500/10 px-2 py-0.5 text-xs font-medium text-red-700 dark:text-red-300">Disabled</span>
			{/if}
			{#if user.mustChangePassword}
				<span class="rounded border border-amber-600/30 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">Must change password</span>
			{/if}
			{#if isCurrentAdmin}
				<span class="text-xs text-ink-muted">(you)</span>
			{/if}
		</div>
		<p class="truncate text-sm text-ink-muted">{user.email}</p>
		<p class="mt-0.5 text-xs text-ink-muted">
			{user.binCount} bins · joined {dateFormatter.format(new Date(user.createdAt))} · last sign in
			{user.lastLoginAt ? dateFormatter.format(new Date(user.lastLoginAt)) : 'never'}
		</p>
	</div>
	<a href="/admin/users/{user.id}" class="button-secondary">
		<Icon name="settings" size={16} />
		Manage
	</a>
</li>
