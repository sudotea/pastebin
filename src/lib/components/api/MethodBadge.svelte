<script lang="ts">
	import type { HttpMethod } from '#lib/apiDocs/index.ts';

	let { method }: { method: HttpMethod } = $props();

	const methodColors: Record<HttpMethod, string> = {
		GET: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
		POST: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
		PATCH: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
		PUT: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
		DELETE: 'bg-red-500/15 text-red-700 dark:text-red-300'
	};
</script>

<span class="rounded px-1.5 py-0.5 font-mono text-xs font-bold {methodColors[method]}">{method}</span>
