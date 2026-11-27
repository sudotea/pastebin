<script lang="ts">
	import { enhance } from '$app/forms';
	import AuthCard from '#lib/components/AuthCard.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { minPasswordLength } from '#lib/limits.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let isSubmitting = $state(false);
</script>

<PageMeta title="Choose a new password" noIndex />

{#if data.email}
	<AuthCard
		title="Choose a new password"
		subtitle="For {data.email}. You will be signed out everywhere."
		errorMessage={form?.errorMessage}
	>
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
			<button type="submit" class="button-primary w-full" disabled={isSubmitting}>
				{isSubmitting ? 'Saving...' : 'Save new password'}
			</button>
		</form>
	</AuthCard>
{:else}
	<AuthCard
		title="Link expired"
		subtitle="This reset link has expired or was already used."
	>
		<a href="/forgot-password" class="button-primary w-full">Get a new link</a>
	</AuthCard>
{/if}
