<script lang="ts">
	import PageMeta from '#lib/components/PageMeta.svelte';
	import { page } from '$app/state';
</script>

<PageMeta
	title={page.status === 404 ? 'Page not found' : 'Something went wrong'}
	description={page.error?.message ?? 'Something went wrong.'}
	noIndex
/>

<div class="flex flex-col items-center gap-4 py-10 text-center">
	<img src="/BinChan.png" alt="BinChan" class="w-48" width="192" height="192" />
	<p class="font-mono text-6xl font-bold text-accent-text">{page.status}</p>
	<h1 class="text-2xl font-semibold">{page.error?.message ?? 'Something went wrong'} (&gt;w&lt;)</h1>
	<a href="/" class="button-primary mt-2">Back to home</a>
</div>
