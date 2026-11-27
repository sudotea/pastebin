<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { enhance } from '$app/forms';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import SingleSignOnButton from '#lib/components/SingleSignOnButton.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let isSubmitting = $state(false);
	let errorMessage = $derived(
		form?.errorMessage ?? (data.flashMessage?.kind === 'error' ? data.flashMessage.text : null)
	);
	let successMessage = $derived(
		data.flashMessage?.kind === 'success' ? data.flashMessage.text : null
	);
</script>

<PageMeta title="Sign in" description="Sign in to THE BIN to manage your bins." />

<AuthCard title="Welcome back" subtitle="Sign in to manage your bins." {errorMessage} {successMessage}>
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
		<FormField
			label="Email"
			name="email"
			type="email"
			autocomplete="email"
			required
			value={form?.email ?? ''}
		/>
		<div class="space-y-1.5">
			<FormField label="Password" name="password" type="password" autocomplete="current-password" required />
			<p class="text-right text-sm">
				<a href="/forgot-password" class="link">Forgot password?</a>
			</p>
		</div>
		<button type="submit" class="button-primary w-full" disabled={isSubmitting}>
			{isSubmitting ? 'Signing in...' : 'Sign in'}
		</button>
	</form>

	{#if data.siteSettings.singleSignOnName}
		<SingleSignOnButton providerName={data.siteSettings.singleSignOnName} />
	{/if}

	{#snippet footer()}
		{#if data.registrationOpen}
			No account yet? <a href="/register" class="link">Create one</a>
		{:else}
			Registration is currently closed.
		{/if}
	{/snippet}
</AuthCard>
