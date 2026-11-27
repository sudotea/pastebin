<script lang="ts">
	import { dismissable } from '#lib/actions/dismissable.ts';
	import Icon, { type IconName } from './Icon.svelte';
	import type { SessionUser } from '#lib/types.ts';

	let { user, registrationEnabled }: { user: SessionUser | null; registrationEnabled: boolean } =
		$props();

	let isOpen = $state(false);
	let initial = $derived(user?.name.charAt(0).toUpperCase() ?? '');

	let menuLinks = $derived<{ title: string; href: string; icon: IconName }[]>([
		{ title: 'Dashboard', href: '/dashboard', icon: 'layout' },
		{ title: 'My bins', href: '/dashboard/bins', icon: 'list' },
		{ title: 'API keys', href: '/dashboard/api-keys', icon: 'key' },
		{ title: 'Account', href: '/dashboard/account', icon: 'user' },
		...(user?.role === 'admin' ? [{ title: 'Admin panel', href: '/admin', icon: 'shield' as const }] : [])
	]);
</script>

{#if user}
	<div class="relative" use:dismissable={() => (isOpen = false)}>
		<button
			type="button"
			class="flex items-center gap-2 rounded-md border border-transparent py-1 pr-2 pl-1 text-sm font-medium transition hover:border-line hover:bg-surface-raised"
			aria-haspopup="menu"
			aria-expanded={isOpen}
			onclick={() => (isOpen = !isOpen)}
		>
			<span
				class="flex size-7 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-ink"
				aria-hidden="true">{initial}</span
			>
			<span class="hidden max-w-32 truncate sm:inline">{user.name}</span>
			<span class="text-ink-subtle"><Icon name="chevronDown" size={14} /></span>
		</button>

		{#if isOpen}
			<div
				class="absolute right-0 mt-2 w-60 overflow-hidden rounded-md border border-line bg-surface"
				role="menu"
			>
				<div class="border-b border-line px-3 py-2.5">
					<p class="truncate text-sm font-semibold">{user.name}</p>
					<p class="truncate text-xs text-ink-muted">{user.email}</p>
				</div>
				<div class="p-1">
					{#each menuLinks as link (link.href)}
						<a
							href={link.href}
							role="menuitem"
							class="flex items-center gap-2.5 rounded px-2.5 py-2 text-sm text-ink-muted transition hover:bg-surface-raised hover:text-ink"
							onclick={() => (isOpen = false)}
						>
							<Icon name={link.icon} size={16} />
							{link.title}
						</a>
					{/each}
				</div>
				<form method="POST" action="/auth/logout" class="border-t border-line p-1">
					<button
						type="submit"
						role="menuitem"
						class="flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-sm text-red-600 transition hover:bg-red-500/10 dark:text-red-400"
					>
						<Icon name="logout" size={16} />
						Sign out
					</button>
				</form>
			</div>
		{/if}
	</div>
{:else}
	<div class="flex items-center gap-1">
		<a href="/login" class="button-ghost">Sign in</a>
		{#if registrationEnabled}
			<a href="/register" class="button-primary hidden sm:inline-flex">Sign up</a>
		{/if}
	</div>
{/if}
