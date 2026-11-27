<script lang="ts" module>
	export type BinPanel = 'qr' | 'embed' | null;
</script>

<script lang="ts">
	import { dismissable } from '#lib/actions/dismissable.ts';
	import CopyButton from '../CopyButton.svelte';
	import Icon, { type IconName } from '../Icon.svelte';
	import type { BinDetails } from '#lib/types.ts';

	let {
		bin,
		shareUrl,
		rawUrl,
		openPanel = $bindable(null)
	}: { bin: BinDetails; shareUrl: string; rawUrl: string; openPanel?: BinPanel } = $props();

	let isMenuOpen = $state(false);

	type MenuItem =
		| { kind: 'link'; label: string; icon: IconName; href: string; isExternal: boolean }
		| { kind: 'panel'; label: string; icon: IconName; panel: Exclude<BinPanel, null> };

	let menuItems = $derived<MenuItem[]>([
		{ kind: 'link', label: 'Open raw', icon: 'external', href: rawUrl, isExternal: true },
		...(bin.language !== 'img'
			? [{ kind: 'link', label: 'Make a copy', icon: 'fork', href: `/?copy=${bin.id}`, isExternal: false } as const]
			: []),
		{ kind: 'panel', label: 'QR code', icon: 'qr', panel: 'qr' },
		...(bin.isEmbeddable ? [{ kind: 'panel', label: 'Embed', icon: 'code', panel: 'embed' } as const] : [])
	]);

	function togglePanel(panel: Exclude<BinPanel, null>) {
		openPanel = openPanel === panel ? null : panel;
		isMenuOpen = false;
	}
</script>

<div class="flex flex-wrap items-center gap-2">
	<CopyButton text={shareUrl} label="Copy link" />
	{#if bin.language !== 'img'}
		<CopyButton text={bin.content} label="Copy code" />
	{/if}

	<div class="relative" use:dismissable={() => (isMenuOpen = false)}>
		<button
			type="button"
			class={['button-secondary', isMenuOpen && 'bg-surface-raised']}
			aria-haspopup="menu"
			aria-expanded={isMenuOpen}
			onclick={() => (isMenuOpen = !isMenuOpen)}
		>
			More
			<Icon name="chevronDown" size={14} />
		</button>
		{#if isMenuOpen}
			<div
				class="absolute right-0 z-20 mt-2 w-48 overflow-hidden rounded-md border border-line bg-surface p-1"
				role="menu"
			>
				{#each menuItems as item (item.label)}
					{@const itemClass =
						'flex w-full items-center gap-2.5 rounded px-2.5 py-2 text-left text-sm text-ink-muted transition hover:bg-surface-raised hover:text-ink'}
					{#if item.kind === 'link'}
						<a
							href={item.href}
							role="menuitem"
							class={itemClass}
							target={item.isExternal ? '_blank' : undefined}
							rel={item.isExternal ? 'noopener' : undefined}
							data-sveltekit-preload-data="off"
							onclick={() => (isMenuOpen = false)}
						>
							<Icon name={item.icon} size={16} />
							{item.label}
						</a>
					{:else}
						<button
							type="button"
							role="menuitemcheckbox"
							aria-checked={openPanel === item.panel}
							class={[itemClass, openPanel === item.panel && 'bg-surface-raised text-ink']}
							onclick={() => togglePanel(item.panel)}
						>
							<Icon name={item.icon} size={16} />
							{item.label}
							{#if openPanel === item.panel}
								<span class="ml-auto"><Icon name="check" size={14} /></span>
							{/if}
						</button>
					{/if}
				{/each}
			</div>
		{/if}
	</div>

	{#if bin.isOwner}
		<a href="/{bin.id}/edit" class="button-primary">
			<Icon name="pencil" size={16} />
			Edit
		</a>
	{/if}
</div>
