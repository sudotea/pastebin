<script lang="ts">
	import { enhance } from '$app/forms';
	import CopyButton from '../../CopyButton.svelte';
	import { minPasswordLength } from '#lib/limits.ts';
	import type { AdminUserSummary } from '#lib/types.ts';

	let {
		user,
		isEmailEnabled,
		resetLink = null
	}: { user: AdminUserSummary; isEmailEnabled: boolean; resetLink?: string | null } = $props();
</script>

<section class="card space-y-5 p-5">
	<div>
		<h2 class="font-semibold">Password</h2>
		<p class="text-sm text-ink-muted">
			{user.hasPassword ? 'This account has a password.' : 'This account has no password yet.'}
			{user.hasSingleSignOn ? 'It can also sign in with single sign-on.' : ''}
		</p>
	</div>

	<div class="space-y-3">
		<h3 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Reset link</h3>
		<p class="text-sm text-ink-muted">A one-time link the user opens to choose a new password. It expires in 1 hour.</p>
		<div class="flex flex-wrap gap-2">
			<form method="POST" action="?/createResetLink" use:enhance>
				<button type="submit" class="button-secondary">Create reset link</button>
			</form>
			{#if isEmailEnabled}
				<form method="POST" action="?/emailResetLink" use:enhance>
					<button type="submit" class="button-secondary">Email reset link</button>
				</form>
			{/if}
		</div>
		{#if resetLink}
			<div class="flex items-center gap-2 rounded-md border border-focus p-2">
				<code class="min-w-0 flex-1 truncate font-mono text-xs">{resetLink}</code>
				<CopyButton text={resetLink} label="Copy link" compact />
			</div>
			<p class="text-xs text-ink-subtle">Send this to the user. It is only shown once.</p>
		{/if}
	</div>

	<form method="POST" action="?/setPassword" class="space-y-3" use:enhance>
		<h3 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Set a password</h3>
		<div class="flex flex-col gap-2 sm:flex-row">
			<input
				type="password"
				name="password"
				class="field sm:max-w-xs"
				placeholder="New password"
				aria-label="New password"
				autocomplete="new-password"
				minlength={minPasswordLength}
				required
			/>
			<button type="submit" class="button-secondary">Set password</button>
		</div>
		<label class="flex items-center gap-2 text-sm">
			<input type="checkbox" name="mustChangePassword" checked />
			Ask them to choose their own password at next visit
		</label>
		<p class="text-xs text-ink-subtle">Setting a password signs the user out everywhere.</p>
	</form>

	<form method="POST" action="?/setMustChangePassword" class="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4" use:enhance>
		<div>
			<h3 class="text-sm font-medium">Force password change</h3>
			<p class="text-xs text-ink-muted">
				{user.mustChangePassword
					? 'The user must pick a new password before using the site.'
					: 'Make the user pick a new password the next time they visit.'}
			</p>
		</div>
		<input type="hidden" name="mustChangePassword" value={String(!user.mustChangePassword)} />
		<button type="submit" class="button-secondary">
			{user.mustChangePassword ? 'Cancel requirement' : 'Require change'}
		</button>
	</form>
</section>
