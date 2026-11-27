<script lang="ts">
	import LanguageIcon from '#lib/components/LanguageIcon.svelte';
	import { page } from '$app/state';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import EndpointSection from '#lib/components/api/EndpointSection.svelte';
	import MethodBadge from '#lib/components/api/MethodBadge.svelte';
	import { buildEndpoints, endpointGroups, errorStatuses } from '#lib/apiDocs/index.ts';
	import { codeLanguages } from '#lib/languages.ts';
	import { formatBytes } from '#lib/limits.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let origin = $derived(page.url.origin);
	let endpoints = $derived(buildEndpoints(origin));
	let endpointSections = $derived(
		endpointGroups
			.map((group) => ({ group, endpoints: endpoints.filter((endpoint) => endpoint.group === group) }))
			.filter((section) => section.endpoints.length > 0)
	);

	const extraSections = [
		{ id: 'authentication', title: 'Authentication' },
		{ id: 'errors', title: 'Errors' },
		{ id: 'limits', title: 'Limits' },
		{ id: 'languages', title: 'Languages' }
	];
</script>

<PageMeta title="API" description="Create and read bins from your own scripts with a simple JSON API. Examples in cURL, JavaScript and Python." />

<div class="grid gap-8 lg:grid-cols-[13rem_1fr]">
	<aside class="hidden lg:block">
		<nav
			class="sticky top-20 max-h-[calc(100vh-6rem)] space-y-4 overflow-y-auto pb-4 text-sm"
			aria-label="API sections"
		>
			{#each endpointSections as section (section.group)}
				<div class="space-y-1">
					<p class="px-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase">{section.group}</p>
					{#each section.endpoints as endpoint (endpoint.id)}
						<a
							href="#{endpoint.id}"
							class="flex items-center gap-2 rounded px-2 py-1.5 text-ink-muted hover:bg-surface-raised hover:text-ink"
						>
							<MethodBadge method={endpoint.method} />
							<span class="truncate">{endpoint.title}</span>
						</a>
					{/each}
				</div>
			{/each}
			<div class="space-y-1">
				<p class="px-2 text-xs font-semibold tracking-wide text-ink-subtle uppercase">Reference</p>
				{#each extraSections as section (section.id)}
					<a
						href="#{section.id}"
						class="block rounded px-2 py-1.5 text-ink-muted hover:bg-surface-raised hover:text-ink"
						>{section.title}</a
					>
				{/each}
			</div>
		</nav>
	</aside>

	<div class="min-w-0 space-y-6">
		<header class="space-y-3">
			<h1 class="text-3xl font-bold tracking-tight">API</h1>
			<p class="text-ink-muted">
				Create and read bins from scripts and tools. An API key is optional. Without one, new bins are
				anonymous.
			</p>
			<div class="flex flex-wrap items-center gap-2 rounded-md border border-line bg-surface px-3 py-2">
				<span class="text-xs font-semibold tracking-wide text-ink-subtle uppercase">Base URL</span>
				<code class="min-w-0 flex-1 truncate font-mono text-sm">{origin}</code>
				<CopyButton text={origin} label="Copy base URL" compact />
			</div>
		</header>

		<section id="authentication" class="card scroll-mt-20 space-y-3 p-5">
			<h2 class="text-lg font-semibold">Authentication</h2>
			<p class="text-sm text-ink-muted">
				Create a key on the <a href="/dashboard/api-keys" class="link">API keys</a> page and send it in the
				Authorization header. Bins you create with a key show up in your dashboard, and you can read your own
				private bins.
			</p>
			<pre class="overflow-x-auto rounded-md bg-code px-3 py-2 font-mono text-sm text-code-ink">Authorization: Bearer tb_your_key_here</pre>
			<p class="text-sm text-ink-muted">
				For password protected bins, send the password in the
				<code class="font-mono">X-Bin-Password</code> header.
			</p>
		</section>

		{#each endpointSections as section (section.group)}
			<h2 class="pt-4 text-xs font-semibold tracking-wide text-ink-subtle uppercase">{section.group}</h2>
			{#each section.endpoints as endpoint (endpoint.id)}
				<EndpointSection {endpoint} />
			{/each}
		{/each}

		<section id="errors" class="card scroll-mt-20 space-y-3 p-5">
			<h2 class="text-lg font-semibold">Errors</h2>
			<p class="text-sm text-ink-muted">
				Errors come back as JSON with a <code class="font-mono">message</code> field when the request
				sends <code class="font-mono">Accept: application/json</code>.
			</p>
			<ul class="divide-y divide-line rounded-md border border-line">
				{#each errorStatuses as error (error.status)}
					<li class="flex gap-4 px-3 py-2.5 text-sm">
						<span class="w-10 shrink-0 font-mono font-bold text-amber-600 dark:text-amber-400"
							>{error.status}</span
						>
						<span class="text-ink-muted">{error.meaning}</span>
					</li>
				{/each}
			</ul>
		</section>

		<section id="limits" class="card scroll-mt-20 space-y-3 p-5">
			<h2 class="text-lg font-semibold">Limits</h2>
			<ul class="list-inside list-disc space-y-1 text-sm text-ink-muted">
				<li>Up to 20 new bins and images per minute from each address</li>
				<li>Text content up to 512 KB per bin</li>
				<li>Images up to {formatBytes(data.siteSettings.maxImageBytes)}, as PNG, JPEG, GIF or WebP</li>
			</ul>
		</section>

		<section id="languages" class="card scroll-mt-20 space-y-3 p-5">
			<h2 class="text-lg font-semibold">Languages</h2>
			<p class="text-sm text-ink-muted">Use one of these ids for the <code class="font-mono">language</code> field.</p>
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
				{#each codeLanguages as language (language.id)}
					<div class="flex items-center gap-2 rounded-md border border-line px-2.5 py-1.5">
						<LanguageIcon languageId={language.id} />
						<code class="font-mono text-sm font-semibold">{language.id}</code>
						<span class="truncate text-xs text-ink-subtle">{language.label}</span>
					</div>
				{/each}
			</div>
		</section>
	</div>
</div>
