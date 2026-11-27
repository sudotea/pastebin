<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { enhance } from '$app/forms';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import SingleSignOnButton from '#lib/components/SingleSignOnButton.svelte';
	import { minPasswordLength } from '#lib/limits.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let isSubmitting = $state(false);
	let subtitle = $derived(
		data.isFirstUser
			? 'You are the first user, so this account will be the site admin.'
			: 'Sign up to keep track of your bins.'
	);
</script>

<PageMeta title="Create account" description="Create a THE BIN account to keep track of your bins." />

{#if data.registrationOpen}
	<AuthCard title="Create account" {subtitle} errorMessage={form?.errorMessage}>
		<form
			method="POST"
			class="space-y-4"
			use:enhance={() => {
				isSubmitting = true;
				return async ({ update }) => {
					await update({ reset: false });
					isSubmitting = false;
				};
			}}
		>
			<FormField label="Display name" name="name" autocomplete="nickname" maxlength={64} value={form?.name ?? ''} />
			<FormField label="Email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
			<FormField
				label="Password"
				name="password"
				type="password"
				autocomplete="new-password"
				minlength={minPasswordLength}
				required
				hint="At least {minPasswordLength} characters."
			/>
			<FormField
				label="Confirm password"
				name="passwordConfirmation"
				type="password"
				autocomplete="new-password"
				minlength={minPasswordLength}
				required
			/>
			<button type="submit" class="button-primary w-full" disabled={isSubmitting}>
				{isSubmitting ? 'Creating account...' : 'Create account'}
			</button>
		</form>

		{#if data.siteSettings.singleSignOnName}
			<SingleSignOnButton providerName={data.siteSettings.singleSignOnName} />
		{/if}

		{#snippet footer()}
			Already have an account? <a href="/login" class="link">Sign in</a>
		{/snippet}
	</AuthCard>
{:else}
	<AuthCard title="Registration closed" subtitle="New accounts are not being accepted right now.">
		<a href="/login" class="button-primary w-full">Sign in instead</a>
	</AuthCard>
{/if}
