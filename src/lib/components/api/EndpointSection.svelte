<script lang="ts">
	import Icon from '../Icon.svelte';
	import CodeBlock from './CodeBlock.svelte';
	import FieldTable from './FieldTable.svelte';
	import MethodBadge from './MethodBadge.svelte';
	import type { Endpoint } from '#lib/apiDocs/index.ts';

	let { endpoint }: { endpoint: Endpoint } = $props();

	const apiKeyLabels = {
		required: 'API key required',
		optional: 'API key optional',
		none: null
	};

	let queryFields = $derived(endpoint.bodyFields.filter((field) => field.type === 'query string'));
	let bodyFields = $derived(endpoint.bodyFields.filter((field) => field.type !== 'query string'));

	function statusColor(status: number): string {
		if (status < 300) return 'text-emerald-600 dark:text-emerald-400';
		if (status < 500) return 'text-amber-600 dark:text-amber-400';
		return 'text-red-600 dark:text-red-400';
	}
</script>

<section id={endpoint.id} class="card scroll-mt-20 space-y-5 p-5">
	<div class="space-y-2">
		<h2 class="text-lg font-semibold">{endpoint.title}</h2>
		<div class="flex flex-wrap items-center gap-2">
			<MethodBadge method={endpoint.method} />
			<code class="font-mono text-sm break-all">{endpoint.path}</code>
			{#if apiKeyLabels[endpoint.apiKey]}
				<span
					class={[
						'ml-auto inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs',
						endpoint.apiKey === 'required' ? 'border-focus text-ink' : 'border-line text-ink-muted'
					]}
				>
					<Icon name="key" size={12} />
					{apiKeyLabels[endpoint.apiKey]}
				</span>
			{/if}
		</div>
		<p class="text-sm text-ink-muted">{endpoint.description}</p>
	</div>

	{#if endpoint.pathParameters.length > 0}
		<FieldTable title="Path parameters" fields={endpoint.pathParameters} />
	{/if}

	{#if queryFields.length > 0}
		<FieldTable title="Query parameters" fields={queryFields} />
	{/if}

	{#if bodyFields.length > 0}
		<FieldTable title={bodyFields.some((field) => field.type === 'binary') ? 'Request body' : 'JSON body'} fields={bodyFields} />
	{/if}

	<div class="space-y-2">
		<h3 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Example request</h3>
		<CodeBlock samples={endpoint.requestSamples} />
	</div>

	<div class="space-y-3">
		<h3 class="text-xs font-semibold tracking-wide text-ink-muted uppercase">Responses</h3>
		{#each endpoint.responses as response (response.status)}
			<div class="space-y-2">
				<p class="flex items-baseline gap-2 text-sm">
					<span class="font-mono font-bold {statusColor(response.status)}">{response.status}</span>
					<span class="text-ink-muted">{response.description}</span>
				</p>
				{#if response.sample}
					<CodeBlock samples={[response.sample]} title="{response.status} response" />
				{/if}
			</div>
		{/each}
	</div>
</section>
