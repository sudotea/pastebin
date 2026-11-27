<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import Icon, { type IconName } from './Icon.svelte';

	interface PanelLink {
		title: string;
		href: string;
		icon: IconName;
	}

	let { label, links, children }: { label: string; links: PanelLink[]; children: Snippet } = $props();
</script>

<div class="grid gap-6 md:grid-cols-[13rem_1fr]">
	<aside>
		<p class="mb-2 px-3 text-xs font-semibold tracking-wide text-ink-muted uppercase">{label}</p>
		<nav class="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:px-0" aria-label={label}>
			{#each links as link (link.href)}
				{@const isCurrent =
					page.url.pathname === link.href ||
					(link.href !== links[0].href && page.url.pathname.startsWith(`${link.href}/`))}
				<a
					href={link.href}
					class={['button-ghost justify-start whitespace-nowrap', isCurrent && 'bg-surface-raised text-ink']}
					aria-current={isCurrent ? 'page' : undefined}
				>
					<Icon name={link.icon} size={16} />
					{link.title}
				</a>
			{/each}
		</nav>
	</aside>
	<div class="min-w-0 space-y-6">
		{@render children()}
	</div>
</div>
