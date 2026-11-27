<script lang="ts">
	import { enhance } from '$app/forms';
	import FormField from '../FormField.svelte';
	import { minPasswordLength } from '#lib/limits.ts';

	let {
		hasPassword,
		hasSingleSignOn,
		mustChangePassword
	}: { hasPassword: boolean; hasSingleSignOn: boolean; mustChangePassword: boolean } = $props();
</script>

<section id="password" class={['card scroll-mt-24 space-y-4 p-5', mustChangePassword && 'border-focus']}>
	<div>
		<h2 class="font-semibold">{hasPassword ? 'Change password' : 'Set a password'}</h2>
		{#if mustChangePassword}
			<p class="text-sm text-ink-muted">A site admin asked you to choose a new password before you continue.</p>
		{:else if !hasPassword && hasSingleSignOn}
			<p class="text-sm text-ink-muted">
				You sign in with single sign-on. Setting a password also lets you sign in with your email.
			</p>
		{/if}
	</div>
	<form method="POST" action="?/changePassword" class="grid gap-4 sm:grid-cols-2" use:enhance>
		{#if hasPassword}
			<div class="sm:col-span-2">
				<FormField
					label="Current password"
					name="currentPassword"
					type="password"
					autocomplete="current-password"
					required
				/>
			</div>
		{/if}
		<FormField
			label="New password"
			name="newPassword"
			type="password"
			autocomplete="new-password"
			minlength={minPasswordLength}
			required
		/>
		<FormField
			label="Confirm new password"
			name="passwordConfirmation"
			type="password"
			autocomplete="new-password"
			minlength={minPasswordLength}
			required
		/>
		<div class="sm:col-span-2">
			<button type="submit" class="button-primary">Update password</button>
		</div>
	</form>
</section>
