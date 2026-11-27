<script lang="ts">
	import { enhance } from '$app/forms';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

	function confirmRevoke(keyName: string) {
		return ({ cancel }: { cancel: () => void }) => {
			if (!confirm(`Revoke "${keyName}"? Scripts using it will stop working.`)) cancel();
		};
	}
</script>

<PageMeta title="API keys" noIndex />

<div>
	<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">API keys</h1>
	<p class="text-ink-muted">
		Send a key with API requests so new bins belong to you. See the <a href="/api" class="link">API docs</a>.
	</p>
</div>

{#if form?.newKey}
	<section class="card space-y-3 border-focus p-5">
		<h2 class="font-semibold">Your new API key</h2>
		<p class="text-sm text-ink-muted">Copy it now. It will not be shown again.</p>
		<div class="flex items-center gap-2">
			<code class="min-w-0 flex-1 truncate rounded bg-surface-raised px-3 py-2 font-mono text-sm">{form.newKey}</code>
			<CopyButton text={form.newKey} label="Copy key" />
		</div>
		<pre class="overflow-x-auto rounded bg-code px-3 py-2 font-mono text-xs text-code-ink">Authorization: Bearer {form.newKey}</pre>
	</section>
{/if}

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<section class="card space-y-4 p-5">
	<h2 class="font-semibold">Create a key</h2>
	<form method="POST" action="?/create" class="flex flex-col gap-3 sm:flex-row" use:enhance>
		<input
			type="text"
			name="name"
			class="field sm:flex-1"
			placeholder="What is it for? For example: laptop script"
			aria-label="Key name"
			maxlength={60}
			autocomplete="off"
		/>
		<button type="submit" class="button-primary">
			<Icon name="plus" size={16} />
			Create key
		</button>
	</form>
</section>

{#if data.apiKeys.length === 0}
	<div class="card p-8 text-center text-sm text-ink-muted">You have no API keys yet.</div>
{:else}
	<ul class="card divide-y divide-line">
		{#each data.apiKeys as apiKey (apiKey.id)}
			<li class="flex flex-wrap items-center gap-3 p-4">
				<span class="text-ink-subtle"><Icon name="key" size={18} /></span>
				<div class="min-w-0 flex-1">
					<p class="truncate font-medium">{apiKey.name}</p>
					<p class="text-xs text-ink-muted">
						<span class="font-mono">{apiKey.keyPrefix}...</span> · created
						{dateFormatter.format(new Date(apiKey.createdAt))} ·
						{apiKey.lastUsedAt ? `last used ${dateFormatter.format(new Date(apiKey.lastUsedAt))}` : 'never used'}
					</p>
				</div>
				<form method="POST" action="?/revoke" use:enhance={confirmRevoke(apiKey.name)}>
					<input type="hidden" name="id" value={apiKey.id} />
					<button type="submit" class="button-danger px-3 py-1.5 text-sm">Revoke</button>
				</form>
			</li>
		{/each}
	</ul>
{/if}
