<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import FormField from '../FormField.svelte';

	let { hasPassword }: { hasPassword: boolean } = $props();

	let binChoice = $state<'keep' | 'delete'>('keep');

	const confirmDeletion: SubmitFunction = ({ cancel }) => {
		if (!confirm('Delete your account? This cannot be undone.')) cancel();
	};
</script>

<section class="card space-y-4 border-red-600/35 p-5 dark:border-red-400/35">
	<div>
		<h2 class="font-semibold text-red-700 dark:text-red-300">Delete account</h2>
		<p class="text-sm text-ink-muted">This removes your account, sessions and API keys for good.</p>
	</div>
	<form method="POST" action="?/deleteAccount" class="space-y-4" use:enhance={confirmDeletion}>
		<fieldset class="space-y-2">
			<legend class="mb-1 text-sm font-medium">Your bins</legend>
			<label class="flex items-center gap-2 text-sm">
				<input type="radio" name="binChoice" value="keep" bind:group={binChoice} />
				Keep them online without an owner (they are deleted after 1 week)
			</label>
			<label class="flex items-center gap-2 text-sm">
				<input type="radio" name="binChoice" value="delete" bind:group={binChoice} />
				Delete them too
			</label>
		</fieldset>
		<div class="sm:max-w-sm">
			{#if hasPassword}
				<FormField label="Your password" name="password" type="password" autocomplete="current-password" required />
			{:else}
				<FormField label="Type your email to confirm" name="confirmEmail" type="email" required />
			{/if}
		</div>
		<button type="submit" class="button-danger">Delete my account</button>
	</form>
</section>
