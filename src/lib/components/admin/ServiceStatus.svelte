<script lang="ts">
	interface ServiceCheck {
		name: string;
		healthy: boolean;
		latencyMs: number | null;
		message: string | null;
	}

	let { service }: { service: ServiceCheck } = $props();
</script>

<div class="card flex items-start gap-3 p-4">
	<span
		class={['mt-1.5 size-2.5 shrink-0 rounded-full', service.healthy ? 'bg-emerald-500' : 'bg-red-500']}
		aria-hidden="true"
	></span>
	<div class="min-w-0">
		<p class="font-medium">{service.name}</p>
		<p class="text-sm text-ink-muted">
			{#if service.healthy}
				Healthy · {service.latencyMs?.toFixed(1)} ms
			{:else}
				Unavailable · <span class="break-words">{service.message}</span>
			{/if}
		</p>
	</div>
</div>
