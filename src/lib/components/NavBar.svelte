<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Icon, { type IconName } from './Icon.svelte';
	import ThemeToggle from './ThemeToggle.svelte';
	import { sourceCodeUrl } from '#lib/site.ts';
	import UserMenu from './UserMenu.svelte';
	import type { SessionUser } from '#lib/types.ts';

	interface NavItem {
		title: string;
		href: string;
		icon: IconName;
	}

	interface Props {
		title: string;
		items: NavItem[];
		user: SessionUser | null;
		registrationEnabled: boolean;
	}

	let { title, items, user, registrationEnabled }: Props = $props();

	let isMenuOpen = $state(false);
	let isHomePage = $derived(page.url.pathname === '/');

	function isActive(href: string) {
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}

	afterNavigate(() => {
		isMenuOpen = false;
	});
</script>

<header class="sticky top-0 z-50 border-b border-line bg-surface">
	<nav class="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4" aria-label="Main">
		<a href="/" class="flex shrink-0 items-center gap-2 font-bold tracking-tight">
			<img src="/BinChan.png" alt="" class="size-7 object-contain" width="28" height="28" />
			<span class="text-base">{title}</span>
		</a>

		<div class="ml-4 hidden items-center md:flex">
			{#each items as item (item.href)}
				<a
					href={item.href}
					class={[
						'relative flex h-14 items-center gap-1.5 px-3 text-sm font-medium transition',
						isActive(item.href) ? 'text-ink' : 'text-ink-muted hover:text-ink'
					]}
					aria-current={isActive(item.href) ? 'page' : undefined}
				>
					<Icon name={item.icon} size={16} />
					{item.title}
					{#if isActive(item.href)}
						<span class="absolute inset-x-3 bottom-0 h-0.5 rounded-t bg-accent" aria-hidden="true"></span>
					{/if}
				</a>
			{/each}
		</div>

		<div class="ml-auto flex min-w-0 items-center gap-1.5">
			{#if !isHomePage}
				<a href="/" class="button-primary hidden px-3 py-1.5 sm:inline-flex">
					<Icon name="plus" size={16} />
					New bin
				</a>
			{/if}
			<a
				href={sourceCodeUrl}
				class="button-ghost hidden px-2 sm:inline-flex"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="Source code on GitHub"
				title="Source code on GitHub"
			>
				<Icon name="github" />
			</a>
			<ThemeToggle />
			<span class="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true"></span>
			<UserMenu {user} {registrationEnabled} />
			<button
				type="button"
				class="button-ghost px-2 md:hidden"
				onclick={() => (isMenuOpen = !isMenuOpen)}
				aria-label="Toggle menu"
				aria-expanded={isMenuOpen}
			>
				<Icon name={isMenuOpen ? 'close' : 'menu'} />
			</button>
		</div>
	</nav>

	{#if isMenuOpen}
		<div class="border-t border-line bg-surface px-4 py-3 md:hidden">
			<div class="flex flex-col gap-1">
				<a href="/" class={['button-ghost justify-start', isHomePage && 'bg-surface-raised text-ink']}>
					<Icon name="plus" size={16} />
					New bin
				</a>
				{#each items as item (item.href)}
					<a
						href={item.href}
						class={['button-ghost justify-start', isActive(item.href) && 'bg-surface-raised text-ink']}
					>
						<Icon name={item.icon} size={16} />
						{item.title}
					</a>
				{/each}
				<a href={sourceCodeUrl} class="button-ghost justify-start" target="_blank" rel="noopener noreferrer">
					<Icon name="github" size={16} />
					GitHub
				</a>
			</div>
			{#if !user && registrationEnabled}
				<a href="/register" class="button-primary mt-3 w-full">Sign up</a>
			{/if}
		</div>
	{/if}
</header>
