<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '../Icon.svelte';
	import { describeDevice } from '#lib/userAgent.ts';
	import type { SessionSummary } from '#lib/types.ts';

	let {
		sessions,
		revokeAction = '?/revokeSession',
		signOutOthersAction = '?/signOutOtherDevices',
		hiddenFields = {}
	}: {
		sessions: SessionSummary[];
		revokeAction?: string;
		signOutOthersAction?: string | null;
		hiddenFields?: Record<string, string>;
	} = $props();

	const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
	let otherSessionCount = $derived(sessions.filter((session) => !session.isCurrent).length);
</script>

<section class="card space-y-4 p-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h2 class="font-semibold">Signed in devices</h2>
			<p class="text-sm text-ink-muted">
				{sessions.length}
				{sessions.length === 1 ? 'active session' : 'active sessions'}
			</p>
		</div>
		{#if signOutOthersAction && otherSessionCount > 0}
			<form method="POST" action={signOutOthersAction} use:enhance>
				{#each Object.entries(hiddenFields) as [fieldName, fieldValue] (fieldName)}
					<input type="hidden" name={fieldName} value={fieldValue} />
				{/each}
				<button type="submit" class="button-secondary">Sign out other devices</button>
			</form>
		{/if}
	</div>

	{#if sessions.length === 0}
		<p class="text-sm text-ink-muted">No active sessions.</p>
	{:else}
		<ul class="divide-y divide-line rounded-md border border-line">
			{#each sessions as session (session.id)}
				{@const device = describeDevice(session.userAgent)}
				<li class="flex flex-wrap items-center gap-3 p-3">
					<span class="text-ink-subtle"><Icon name={device.isMobile ? 'phone' : 'monitor'} size={20} /></span>
					<div class="min-w-0 flex-1">
						<p class="flex flex-wrap items-center gap-2 text-sm font-medium">
							{device.label}
							{#if session.isCurrent}
								<span class="rounded bg-focus/25 px-1.5 py-0.5 text-xs font-medium">This device</span>
							{/if}
						</p>
						<p class="text-xs text-ink-muted">
							{session.ipAddress ?? 'Unknown address'} · last active
							{dateFormatter.format(new Date(session.lastSeenAt))} · signed in
							{dateFormatter.format(new Date(session.createdAt))}
						</p>
					</div>
					{#if !session.isCurrent}
						<form method="POST" action={revokeAction} use:enhance>
							{#each Object.entries(hiddenFields) as [fieldName, fieldValue] (fieldName)}
								<input type="hidden" name={fieldName} value={fieldValue} />
							{/each}
							<input type="hidden" name="sessionId" value={session.id} />
							<button type="submit" class="button-ghost px-3 py-1.5 text-sm">Sign out</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>
