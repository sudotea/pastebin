<script lang="ts">
	import Icon, { type IconName } from '../Icon.svelte';

	let { icon, title, text }: { icon: IconName; title: string; text: string } = $props();
</script>

<div class="card flex gap-4 p-5">
	<span
		class="flex size-10 shrink-0 items-center justify-center rounded-md border border-line-strong bg-canvas text-ink"
		aria-hidden="true"
	>
		<Icon name={icon} size={20} />
	</span>
	<div class="min-w-0">
		<h3 class="font-semibold">{title}</h3>
		<p class="mt-1 text-sm text-ink-muted">{text}</p>
	</div>
</div>
