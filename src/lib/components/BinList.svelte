<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';
	import LanguageBadge from './LanguageBadge.svelte';
	import { formatBytes } from '#lib/limits.ts';
	import type { BinSummary } from '#lib/types.ts';

	interface Props {
		bins: (BinSummary & { ownerEmail?: string | null })[];
		isManageable?: boolean;
		isEditable?: boolean;
		showOwner?: boolean;
	}

	let { bins, isManageable = true, isEditable = isManageable, showOwner = false }: Props = $props();

	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

	let selectedIds = $state<string[]>([]);

	let visibleIds = $derived(bins.map((bin) => bin.id));
	let selectedCount = $derived(selectedIds.filter((binId) => visibleIds.includes(binId)).length);
	let isAllSelected = $derived(bins.length > 0 && selectedCount === bins.length);

	function toggleAll() {
		selectedIds = isAllSelected ? [] : [...visibleIds];
	}

	function confirmBulkDelete({ cancel }: { cancel: () => void }) {
		if (!confirm(`Delete ${selectedCount} selected ${selectedCount === 1 ? 'bin' : 'bins'}? This cannot be undone.`)) {
			cancel();
			return;
		}
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			selectedIds = [];
		};
	}
</script>

{#if bins.length === 0}
	<div class="card p-10 text-center text-ink-muted">
		No bins found. <a href="/" class="link">Create one</a>
	</div>
{:else}
	<div class="card">
		{#if isManageable}
			<form
				method="POST"
				action="?/deleteSelected"
				class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-2.5"
				use:enhance={confirmBulkDelete}
			>
				<label class="flex items-center gap-2 text-sm text-ink-muted">
					<input type="checkbox" checked={isAllSelected} onchange={toggleAll} />
					{selectedCount > 0 ? `${selectedCount} selected` : 'Select all'}
				</label>
				{#each selectedIds as binId (binId)}
					<input type="hidden" name="id" value={binId} />
				{/each}
				<button type="submit" class="button-danger px-3 py-1.5 text-sm" disabled={selectedCount === 0}>
					<Icon name="trash" size={14} />
					Delete selected
				</button>
			</form>
		{/if}
		<ul class="divide-y divide-line">
			{#each bins as bin (bin.id)}
				<li class="flex flex-wrap items-center gap-3 p-4">
					{#if isManageable}
						<input
							type="checkbox"
							value={bin.id}
							bind:group={selectedIds}
							aria-label="Select {bin.name}"
						/>
					{/if}
					<div class="min-w-0 flex-1">
						<a href="/{bin.id}" class="block truncate font-medium hover:text-accent-text">{bin.name}</a>
						<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-muted">
							<LanguageBadge languageId={bin.language} />
							{#if showOwner}
								<span class="font-mono">{bin.id}</span>
								<span>{bin.ownerEmail ?? 'anonymous'}</span>
							{/if}
							<span>{dateFormatter.format(new Date(bin.createdAt))}</span>
							<span>{formatBytes(bin.sizeBytes)}</span>
							<span class="inline-flex items-center gap-1" title="Views">
								<Icon name="eye" size={12} />{bin.viewCount}
							</span>
							{#if bin.visibility !== 'link'}
								<span class="inline-flex items-center gap-1">
									<Icon name="lock" size={12} />{bin.visibility === 'private' ? 'Only me' : 'Password'}
								</span>
							{/if}
							{#if bin.expiresAt}
								<span class="inline-flex items-center gap-1">
									<Icon name="clock" size={12} />{dateFormatter.format(new Date(bin.expiresAt))}
								</span>
							{/if}
							{#if bin.burnAfterReading}
								<span class="inline-flex items-center gap-1"><Icon name="flame" size={12} />Burn</span>
							{/if}
						</div>
					</div>
					{#if isEditable}
						<a href="/{bin.id}/edit" class="button-ghost px-2.5" aria-label="Edit {bin.name}" title="Edit">
							<Icon name="pencil" size={16} />
						</a>
					{/if}
				</li>
			{/each}
		</ul>
	</div>
{/if}
