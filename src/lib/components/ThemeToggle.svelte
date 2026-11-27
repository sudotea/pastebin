<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';

	let isDark = $state(false);

	onMount(() => {
		isDark = document.documentElement.classList.contains('dark');
	});

	function toggleTheme() {
		isDark = !isDark;
		document.documentElement.classList.toggle('dark', isDark);
		try {
			localStorage.setItem('theme', isDark ? 'dark' : 'light');
		} catch {}
	}
</script>

<button
	type="button"
	class="button-ghost px-2"
	onclick={toggleTheme}
	aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
>
	<Icon name={isDark ? 'sun' : 'moon'} />
</button>
