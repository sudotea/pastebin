<script lang="ts">
	import { enhance } from '$app/forms';
	import DeleteAccountSection from '#lib/components/account/DeleteAccountSection.svelte';
	import EmailSection from '#lib/components/account/EmailSection.svelte';
	import PasswordSection from '#lib/components/account/PasswordSection.svelte';
	import SessionsSection from '#lib/components/account/SessionsSection.svelte';
	import FormField from '#lib/components/FormField.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let account = $derived(data.account);
	let joinedDate = $derived(
		new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date(account.createdAt))
	);
</script>

<PageMeta title="Account" noIndex />

<div class="max-w-3xl space-y-6">
	<div>
		<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Account</h1>
		<p class="text-ink-muted">
			{account.email} · {account.role === 'admin' ? 'Site admin' : 'Member'} · joined {joinedDate}
		</p>
	</div>

	{#if account.mustChangePassword}
		<StatusMessage errorMessage="Choose a new password to keep using the site." />
	{/if}

	<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

	<PasswordSection
		hasPassword={account.hasPassword}
		hasSingleSignOn={account.hasSingleSignOn}
		mustChangePassword={account.mustChangePassword}
	/>

	{#if !account.mustChangePassword}
		<section class="card space-y-4 p-5">
			<h2 class="font-semibold">Profile</h2>
			<form method="POST" action="?/updateName" class="flex flex-col gap-3 sm:flex-row sm:items-end" use:enhance>
				<div class="flex-1">
					<FormField label="Display name" name="name" maxlength={64} value={account.name} />
				</div>
				<button type="submit" class="button-primary">Save</button>
			</form>
		</section>

		<EmailSection email={account.email} hasPassword={account.hasPassword} />

		<SessionsSection sessions={data.sessions} />

		<DeleteAccountSection hasPassword={account.hasPassword} />
	{/if}
</div>
