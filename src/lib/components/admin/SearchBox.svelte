<script lang="ts">
	let { value, placeholder }: { value: string; placeholder: string } = $props();
</script>

<form method="GET" class="flex w-full gap-2 sm:w-auto" data-sveltekit-keepfocus>
	<input type="search" name="search" class="field min-w-0 sm:w-64" {placeholder} aria-label={placeholder} {value} />
	<button type="submit" class="button-secondary">Search</button>
</form>
