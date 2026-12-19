<script lang="ts">
	import { enhance } from '$app/forms';
	import FormField from '../FormField.svelte';
	import Icon from '../Icon.svelte';
	import StatusMessage from '../StatusMessage.svelte';

	let { errorMessage }: { errorMessage?: string } = $props();

	let isSubmitting = $state(false);
</script>

<div class="mx-auto max-w-sm space-y-5">
	<div class="space-y-2 text-center">
		<span class="mx-auto flex size-12 items-center justify-center rounded-md bg-surface-raised text-ink-muted">
			<Icon name="lock" size={22} />
		</span>
		<h1 class="text-2xl font-bold tracking-tight">This bin is protected</h1>
		<p class="text-sm text-ink-muted">
			This bin is encrypted. Enter its password to open it.
		</p>
	</div>
	<StatusMessage {errorMessage} />
	<form
		method="POST"
		action="?/unlock"
		class="card space-y-4 p-5"
		use:enhance={() => {
			isSubmitting = true;
			return async ({ update }) => {
				await update();
				isSubmitting = false;
			};
		}}
	>
		<FormField label="Password" name="password" type="password" autocomplete="off" required />
		<button type="submit" class="button-primary w-full" disabled={isSubmitting}>Open bin</button>
	</form>
</div>
