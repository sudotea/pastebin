<script lang="ts">
	import { enhance } from '$app/forms';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let isSubmitting = $state(false);
</script>

<PageMeta title="Forgot password" noIndex />

<AuthCard
	title="Forgot your password?"
	subtitle={data.isEmailEnabled
		? 'Enter your email and we will send you a link to choose a new one.'
		: 'Ask a site admin for a password reset link.'}
	errorMessage={form?.errorMessage}
	successMessage={form?.successMessage}
>
	{#if data.isEmailEnabled}
		<form
			method="POST"
			class="space-y-4"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ update }) => {
					await update();
					isSubmitting = false;
				};
			}}
		>
			<FormField label="Email" name="email" type="email" autocomplete="email" required />
			<button type="submit" class="button-primary w-full" disabled={isSubmitting}>
				{isSubmitting ? 'Sending...' : 'Send reset link'}
			</button>
		</form>
	{:else}
		<p class="text-sm text-ink-muted">
			This site does not send emails. A site admin can create a one-time reset link for you from the admin panel.
		</p>
	{/if}

	{#snippet footer()}
		Remembered it? <a href="/login" class="link">Sign in</a>
	{/snippet}
</AuthCard>
