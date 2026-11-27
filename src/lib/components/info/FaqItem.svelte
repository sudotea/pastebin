<script lang="ts">
	import Icon from '../Icon.svelte';

	let { question, answer }: { question: string; answer: string } = $props();
</script>

<details class="group">
	<summary
		class="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-medium transition hover:bg-surface-raised [&::-webkit-details-marker]:hidden"
	>
		{question}
		<span class="shrink-0 text-ink-subtle transition group-open:rotate-180">
			<Icon name="chevronDown" size={18} />
		</span>
	</summary>
	<p class="px-5 pb-4 text-sm leading-relaxed text-ink-muted">{answer}</p>
</details>
