<script lang="ts">
	import type { EndpointField } from '#lib/apiDocs/index.ts';

	let { title, fields }: { title: string; fields: EndpointField[] } = $props();
</script>

<div class="space-y-2">
	<h4 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">{title}</h4>
	<ul class="divide-y divide-line rounded-md border border-line">
		{#each fields as field (field.name)}
			<li class="flex flex-col gap-1 px-3 py-2.5 sm:flex-row sm:items-baseline sm:gap-4">
				<div class="flex shrink-0 items-center gap-2 sm:w-44">
					<code class="font-mono text-sm font-semibold">{field.name}</code>
					<span class="font-mono text-xs text-ink-subtle">{field.type}</span>
				</div>
				<p class="flex-1 text-sm text-ink-muted">
					{#if field.required}
						<span class="mr-1 text-xs font-semibold text-red-600 dark:text-red-400">Required</span>
					{/if}
					{field.description}
				</p>
			</li>
		{/each}
	</ul>
</div>
