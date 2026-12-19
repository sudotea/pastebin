<script lang="ts">
	import { untrack } from 'svelte';
	import Icon, { type IconName } from './Icon.svelte';
	import {
		anonymousExpiryChoices,
		expiryChoices,
		minBinPasswordLength,
		visibilityChoices
	} from '#lib/binOptions.ts';
	import type { BinVisibility } from '#lib/types.ts';

	interface Props {
		isImage: boolean;
		isSignedIn: boolean;
		isEditing?: boolean;
		initialVisibility?: BinVisibility;
		currentExpiresAt?: string | null;
	}

	let {
		isImage,
		isSignedIn,
		isEditing = false,
		initialVisibility = 'link',
		currentExpiresAt = null
	}: Props = $props();

	const visibilityIcons: Record<BinVisibility, IconName> = {
		link: 'link',
		password: 'lock',
		private: 'eye'
	};

	let visibility = $state<BinVisibility>(untrack(() => initialVisibility));
	let burnAfterReading = $state(false);
	let hadPassword = untrack(() => initialVisibility === 'password');

	let availableExpiryChoices = $derived(isSignedIn ? expiryChoices : anonymousExpiryChoices);
	let defaultExpiry = $derived(isSignedIn ? 'never' : '1w');

	let canBurn = $derived(!isImage && visibility !== 'private' && !isEditing);
	let currentExpiryLabel = $derived(
		currentExpiresAt
			? `Keep current (${new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(currentExpiresAt))})`
			: 'Keep current (never)'
	);
</script>

<details class="group rounded-md border border-line bg-surface" open={isEditing || undefined}>
	<summary
		class="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-medium text-ink-muted select-none hover:text-ink"
	>
		<span class="transition group-open:rotate-90"><Icon name="arrowRight" size={14} /></span>
		Sharing and expiry
	</summary>

	<div class="space-y-4 border-t border-line p-3 sm:p-4">
		<fieldset class="space-y-2">
			<legend class="mb-2 text-xs font-semibold tracking-wide text-ink-muted uppercase">Who can open it</legend>
			<div class="grid gap-2 sm:grid-cols-3">
				{#each visibilityChoices as choice (choice.id)}
					{@const isLocked = choice.id === 'private' && !isSignedIn}
					<label
						class={[
							'flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition',
							visibility === choice.id
								? 'border-focus bg-surface-raised'
								: 'border-line hover:border-line-strong',
							isLocked && 'cursor-not-allowed opacity-50'
						]}
					>
						<input
							type="radio"
							name="visibility"
							value={choice.id}
							bind:group={visibility}
							disabled={isLocked}
							class="sr-only"
						/>
						<span class={visibility === choice.id ? 'text-ink' : 'text-ink-subtle'}>
							<Icon name={visibilityIcons[choice.id]} size={18} />
						</span>
						<span class="min-w-0">
							<span class="block text-sm font-medium">{choice.label}</span>
							<span class="block text-xs text-ink-muted">
								{isLocked ? 'Sign in to use this.' : choice.description}
							</span>
						</span>
					</label>
				{/each}
			</div>
			{#if visibility === 'password'}
				<input
					type="password"
					name="binPassword"
					class="field sm:max-w-sm"
					autocomplete="new-password"
					minlength={minBinPasswordLength}
					required={!(isEditing && hadPassword)}
					placeholder={isEditing && hadPassword ? 'Leave blank to keep the current password' : 'Choose a password'}
					aria-label="Bin password"
				/>
				<p class="text-xs text-ink-muted">
					The bin is encrypted with this password. Nobody, not even site admins, can read it without the
					password, and a lost password cannot be recovered.
				</p>
			{/if}
		</fieldset>

		<div class="grid gap-4 sm:grid-cols-2 sm:items-start">
			<label class="block space-y-1.5">
				<span class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Delete after</span>
				<select name="expiry" class="field">
					{#if isEditing}
						<option value="keep">{currentExpiryLabel}</option>
					{/if}
					{#each availableExpiryChoices as choice (choice.id)}
						<option value={choice.id} selected={!isEditing && choice.id === defaultExpiry}>{choice.label}</option>
					{/each}
				</select>
				{#if !isSignedIn}
					<span class="block text-xs text-ink-muted">
						Bins made without an account are deleted within a week. <a href="/login" class="link">Sign in</a> to keep them longer.
					</span>
				{/if}
			</label>

			{#if canBurn}
				<label
					class="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-line px-3 py-2 transition hover:border-line-strong"
				>
					<span class="min-w-0">
						<span class="flex items-center gap-1.5 text-sm font-medium">
							<Icon name="flame" size={14} />
							Burn after reading
						</span>
						<span class="block text-xs text-ink-muted">Deleted the first time someone else opens it.</span>
					</span>
					<input type="checkbox" name="burnAfterReading" bind:checked={burnAfterReading} class="peer sr-only" />
					<span
						class="relative h-5 w-9 shrink-0 rounded-full bg-line-strong transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-focus after:absolute after:top-0.5 after:left-0.5 after:size-4 after:rounded-full after:bg-surface after:transition peer-checked:after:translate-x-4"
						aria-hidden="true"
					></span>
				</label>
			{/if}
		</div>
	</div>
</details>
