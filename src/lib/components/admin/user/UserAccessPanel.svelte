<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { AdminUserSummary } from '#lib/types.ts';

	let { user, apiKeyCount }: { user: AdminUserSummary; apiKeyCount: number } = $props();

	let deleteBins = $state(true);

	function confirmAction(message: string): SubmitFunction {
		return ({ cancel }) => {
			if (!confirm(`${user.email}: ${message}`)) cancel();
		};
	}
</script>

<section class="card space-y-4 p-5">
	<h2 class="font-semibold">Access</h2>
	<div class="flex flex-wrap gap-2">
		<form method="POST" action="?/setRole" use:enhance>
			<input type="hidden" name="role" value={user.role === 'admin' ? 'user' : 'admin'} />
			<button type="submit" class="button-secondary">{user.role === 'admin' ? 'Remove admin' : 'Make admin'}</button>
		</form>
		<form method="POST" action="?/setDisabled" use:enhance>
			<input type="hidden" name="disabled" value={String(!user.disabled)} />
			<button type="submit" class="button-secondary">{user.disabled ? 'Enable account' : 'Disable account'}</button>
		</form>
		<form method="POST" action="?/signOut" use:enhance={confirmAction('sign out of every device?')}>
			<button type="submit" class="button-secondary">Sign out everywhere</button>
		</form>
		<form method="POST" action="?/revokeApiKeys" use:enhance={confirmAction('revoke every API key?')}>
			<button type="submit" class="button-secondary" disabled={apiKeyCount === 0}>
				Revoke API keys ({apiKeyCount})
			</button>
		</form>
	</div>
</section>

<section class="card space-y-4 border-red-600/35 p-5 dark:border-red-400/35">
	<h2 class="font-semibold text-red-700 dark:text-red-300">Danger zone</h2>
	<div class="flex flex-wrap items-center gap-2">
		<form method="POST" action="?/deleteBins" use:enhance={confirmAction('delete every bin they own?')}>
			<button type="submit" class="button-danger" disabled={user.binCount === 0}>
				Delete all bins ({user.binCount})
			</button>
		</form>
		<form
			method="POST"
			action="?/delete"
			class="flex flex-wrap items-center gap-2"
			use:enhance={confirmAction('delete this account? This cannot be undone.')}
		>
			<input type="hidden" name="deleteBins" value={String(deleteBins)} />
			<button type="submit" class="button-danger">Delete account</button>
			<label class="flex items-center gap-1.5 text-sm text-ink-muted">
				<input type="checkbox" bind:checked={deleteBins} />
				and their bins
			</label>
		</form>
	</div>
</section>
