<script lang="ts">
	import { enhance } from '$app/forms';
	import FormField from '../FormField.svelte';

	let { email, hasPassword }: { email: string; hasPassword: boolean } = $props();
</script>

<section class="card space-y-4 p-5">
	<div>
		<h2 class="font-semibold">Email address</h2>
		<p class="text-sm text-ink-muted">You sign in with <span class="font-medium text-ink">{email}</span>.</p>
	</div>
	{#if hasPassword}
		<form method="POST" action="?/changeEmail" class="grid gap-4 sm:grid-cols-2" use:enhance>
			<FormField label="New email" name="email" type="email" autocomplete="email" required />
			<FormField label="Your password" name="password" type="password" autocomplete="current-password" required />
			<div class="sm:col-span-2">
				<button type="submit" class="button-primary">Change email</button>
			</div>
		</form>
	{:else}
		<p class="text-sm text-ink-muted">Set a password above to change your email here.</p>
	{/if}
</section>
