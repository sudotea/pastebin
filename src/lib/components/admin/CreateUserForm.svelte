<script lang="ts">
	import { enhance } from '$app/forms';
	import { minPasswordLength } from '#lib/limits.ts';
</script>

<details class="card group">
	<summary class="cursor-pointer list-none px-5 py-3 font-semibold select-none">
		<span class="inline-block transition group-open:rotate-90">&rsaquo;</span>
		Add a user
	</summary>
	<form
		method="POST"
		action="?/create"
		class="grid gap-3 border-t border-line p-5 sm:grid-cols-2"
		use:enhance={() =>
			async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
			}}
	>
		<input type="email" name="email" class="field" placeholder="Email" aria-label="Email" required />
		<input type="text" name="name" class="field" placeholder="Display name (optional)" aria-label="Display name" maxlength={64} />
		<input
			type="password"
			name="password"
			class="field"
			placeholder="Password"
			aria-label="Password"
			autocomplete="new-password"
			minlength={minPasswordLength}
			required
		/>
		<select name="role" class="field" aria-label="Role">
			<option value="user">Member</option>
			<option value="admin">Admin</option>
		</select>
		<button type="submit" class="button-primary sm:col-span-2 sm:justify-self-start">Create account</button>
	</form>
</details>
