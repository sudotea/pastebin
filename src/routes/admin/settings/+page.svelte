<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { enhance } from '$app/forms';
	import FormField from '#lib/components/FormField.svelte';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import UsageBar from '#lib/components/admin/UsageBar.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const bytesPerMegabyte = 1024 * 1024;
	const bytesPerGigabyte = 1024 * bytesPerMegabyte;

	let settings = $derived(data.settings);
	let imageMegabytes = $derived(Number((settings.maxImageBytes / bytesPerMegabyte).toFixed(2)));
	let storageGigabytes = $derived(Number((settings.maxStorageBytes / bytesPerGigabyte).toFixed(2)));
</script>

<PageMeta title="Settings - Admin" noIndex />

<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<form method="POST" class="space-y-6" use:enhance={() => async ({ update }) => update({ reset: false })}>
	<section class="card space-y-3 p-5">
		<h2 class="font-semibold">Accounts</h2>
		<label class="flex items-start gap-3">
			<input
				type="checkbox"
				name="registrationEnabled"
				class="mt-0.5 rounded"
				checked={settings.registrationEnabled}
			/>
			<span>
				<span class="block text-sm font-medium">Allow new registrations</span>
				<span class="block text-xs text-ink-muted">
					Applies to email sign up and to new single sign-on accounts. Existing users can always sign in.
				</span>
			</span>
		</label>
	</section>

	<section class="card space-y-4 p-5">
		<h2 class="font-semibold">Uploads and storage</h2>
		<FormField
			label="Maximum image size (MB)"
			name="maxImageMegabytes"
			type="number"
			min="0.1"
			max={data.hardMaxImageMegabytes}
			step="0.1"
			required
			value={imageMegabytes}
			hint="Up to {data.hardMaxImageMegabytes} MB. The server BODY_SIZE_LIMIT must be larger than this value."
		/>
		<FormField
			label="Maximum total image storage (GB)"
			name="maxStorageGigabytes"
			type="number"
			min="0.1"
			step="0.1"
			required
			value={storageGigabytes}
			hint="The total size of all uploaded images. New images are refused once this limit is reached."
		/>
		<UsageBar usedBytes={data.usedStorageBytes} maxBytes={settings.maxStorageBytes} />
	</section>

	<button type="submit" class="button-primary">Save settings</button>
</form>
