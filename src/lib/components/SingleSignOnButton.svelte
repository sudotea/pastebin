<script lang="ts">
	let { providerName }: { providerName: string } = $props();
</script>

<div class="relative py-1 text-center text-xs text-ink-subtle uppercase">
	<span class="relative z-10 bg-surface px-2">or</span>
	<span class="absolute inset-x-0 top-1/2 border-t border-line"></span>
</div>

<a href="/auth/oidc" class="button-secondary w-full" data-sveltekit-reload>
	Continue with {providerName}
</a>
