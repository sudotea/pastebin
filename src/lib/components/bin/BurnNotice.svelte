<script lang="ts">
	import { enhance } from '$app/forms';
	import CopyButton from '../CopyButton.svelte';
	import Icon from '../Icon.svelte';
	import StatusMessage from '../StatusMessage.svelte';

	let {
		errorMessage,
		shareUrl,
		wasJustCreated = false
	}: { errorMessage?: string; shareUrl: string; wasJustCreated?: boolean } = $props();

	let isSubmitting = $state(false);
</script>

<div class="mx-auto max-w-md space-y-5 text-center">
	<span class="mx-auto flex size-12 items-center justify-center rounded-md bg-surface-raised text-ink-muted">
		<Icon name="flame" size={22} />
	</span>
	<div class="space-y-2">
		<h1 class="text-2xl font-bold tracking-tight">This bin burns after reading</h1>
		<p class="text-sm text-ink-muted">
			It will be deleted as soon as you open it. Make sure you are ready to copy what you need.
		</p>
	</div>
	<StatusMessage {errorMessage} />
	{#if wasJustCreated}
		<div class="card space-y-3 p-4 text-left">
			<p class="text-sm text-ink-muted">
				Your bin is ready. Share this link. Opening it yourself will delete it.
			</p>
			<div class="flex items-center gap-2">
				<code class="min-w-0 flex-1 truncate rounded bg-surface-raised px-2 py-1.5 text-sm">{shareUrl}</code>
				<CopyButton text={shareUrl} label="Copy link" />
			</div>
		</div>
	{/if}
	<form
		method="POST"
		action="?/reveal"
		use:enhance={() => {
			isSubmitting = true;
			return async ({ update }) => {
				await update({ reset: false });
				isSubmitting = false;
			};
		}}
	>
		<button type="submit" class="button-primary" disabled={isSubmitting}>
			<Icon name="eye" size={16} />
			Open and delete
		</button>
	</form>
</div>
