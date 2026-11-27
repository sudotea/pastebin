<script lang="ts">
	import { enhance } from '$app/forms';
	import type { AdminUserSummary } from '#lib/types.ts';

	let { user }: { user: AdminUserSummary } = $props();
</script>

<section class="card space-y-4 p-5">
	<h2 class="font-semibold">Profile</h2>
	<form method="POST" action="?/rename" class="flex flex-col gap-2 sm:flex-row" use:enhance>
		<input
			type="text"
			name="name"
			class="field"
			value={user.name}
			maxlength={64}
			aria-label="Display name"
			required
		/>
		<button type="submit" class="button-secondary whitespace-nowrap">Rename</button>
	</form>
	<form method="POST" action="?/changeEmail" class="flex flex-col gap-2 sm:flex-row" use:enhance>
		<input type="email" name="email" class="field" value={user.email} aria-label="Email address" required />
		<button type="submit" class="button-secondary whitespace-nowrap">Change email</button>
	</form>
</section>
