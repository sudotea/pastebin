<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import StatusMessage from '#lib/components/StatusMessage.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();

	let runningAction = $state<string | null>(null);

	const tools = [
		{
			action: 'testStorage',
			title: 'Test image storage',
			description: 'Checks that the S3 / RustFS bucket can be reached with the configured keys.',
			buttonLabel: 'Run test',
			confirmText: null
		},
		{
			action: 'removeOrphanedImages',
			title: 'Remove unused images',
			description: 'Deletes images in the storage bucket that no bin points to, such as leftovers from failed uploads.',
			buttonLabel: 'Clean up',
			confirmText: 'Delete every stored image that is not used by a bin?'
		},
		{
			action: 'removeExpiredBins',
			title: 'Remove expired bins',
			description: 'Expired bins are cleaned up every few minutes. Run this to remove them right now.',
			buttonLabel: 'Remove now',
			confirmText: null
		},
		{
			action: 'signOutEveryone',
			title: 'Sign out everyone',
			description: 'Ends every active session except yours. Useful after a security incident.',
			buttonLabel: 'Sign out all',
			confirmText: 'Sign out every user except you?'
		}
	];

	function runTool(action: string, confirmText: string | null): SubmitFunction {
		return ({ cancel }) => {
			if (confirmText && !confirm(confirmText)) {
				cancel();
				return;
			}
			runningAction = action;
			return async ({ update }) => {
				await update();
				runningAction = null;
			};
		};
	}
</script>

<PageMeta title="Tools - Admin" noIndex />

<h1 class="text-2xl font-bold tracking-tight sm:text-3xl">Tools</h1>

<StatusMessage successMessage={form?.successMessage} errorMessage={form?.errorMessage} />

<div class="grid gap-4 sm:grid-cols-2">
	{#each tools as tool (tool.action)}
		<form
			method="POST"
			action="?/{tool.action}"
			class="card flex flex-col gap-3 p-5"
			use:enhance={runTool(tool.action, tool.confirmText)}
		>
			<div class="flex-1">
				<h2 class="font-semibold">{tool.title}</h2>
				<p class="mt-1 text-sm text-ink-muted">{tool.description}</p>
			</div>
			<button
				type="submit"
				class={tool.confirmText ? 'button-danger self-start' : 'button-secondary self-start'}
				disabled={runningAction !== null}
			>
				{runningAction === tool.action ? 'Working...' : tool.buttonLabel}
			</button>
		</form>
	{/each}
</div>
