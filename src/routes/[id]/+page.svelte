<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { page } from '$app/state';
	import BinActions, { type BinPanel } from '#lib/components/bin/BinActions.svelte';
	import BinContent from '#lib/components/bin/BinContent.svelte';
	import BinHeader from '#lib/components/bin/BinHeader.svelte';
	import BinPasswordPrompt from '#lib/components/bin/BinPasswordPrompt.svelte';
	import BurnNotice from '#lib/components/bin/BurnNotice.svelte';
	import EmbedPanel from '#lib/components/bin/EmbedPanel.svelte';
	import QrCodePanel from '#lib/components/bin/QrCodePanel.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let openPanel = $state<BinPanel>(null);

	let bin = $derived(form?.revealedBin ?? data.bin);
	let shareUrl = $derived(`${page.url.origin}/${data.binId}`);
	let rawUrl = $derived(bin ? `/${bin.id}/raw?v=${encodeURIComponent(bin.updatedAt)}` : '');
	let wasJustCreated = $derived(page.url.searchParams.has('created'));
	let metaDescription = $derived(
		!bin || bin.visibility !== 'link'
			? 'A bin shared on THE BIN'
			: bin.language === 'img'
				? `Image shared on THE BIN: ${bin.name}`
				: bin.content.slice(0, 400).replace(/\s+/g, ' ').trim() || bin.name
	);
</script>

<PageMeta
	title={bin && bin.visibility === 'link' ? bin.name : 'Shared bin'}
	description={metaDescription}
	imagePath={bin?.language === 'img' && bin.visibility === 'link' ? rawUrl : undefined}
	imageAlt={bin?.name}
	type="article"
	noIndex
/>

{#if !bin && data.state === 'locked'}
	<BinPasswordPrompt errorMessage={form?.errorMessage} />
{:else if !bin}
	<BurnNotice errorMessage={form?.errorMessage} {shareUrl} {wasJustCreated} />
{:else}
	<div class="space-y-4">
		{#if form?.revealedBin}
			<StatusMessage errorMessage="This bin has now been deleted. Copy anything you need before leaving the page." />
		{:else if wasJustCreated && bin.burnAfterReading}
			<StatusMessage successMessage="Bin created. It will be deleted the first time someone else opens the link." />
		{/if}

		<div class="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
			<BinHeader {bin} />
			<BinActions {bin} {shareUrl} {rawUrl} bind:openPanel />
		</div>

		{#if openPanel === 'qr'}
			<QrCodePanel url={shareUrl} fileName={bin.id} onClose={() => (openPanel = null)} />
		{:else if openPanel === 'embed'}
			<EmbedPanel {bin} origin={page.url.origin} onClose={() => (openPanel = null)} />
		{/if}

		<BinContent {bin} {rawUrl} />
	</div>
{/if}
