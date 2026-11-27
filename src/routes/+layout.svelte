<script lang="ts">
	import './layout.css';
	import type { IconName } from '#lib/components/Icon.svelte';
	import NavBar from '#lib/components/NavBar.svelte';
	import PageTimingReporter from '#lib/components/PageTimingReporter.svelte';
	import SiteFooter from '#lib/components/SiteFooter.svelte';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const navItems: { title: string; href: string; icon: IconName }[] = [
		{ title: 'Info', href: '/info', icon: 'info' },
		{ title: 'API', href: '/api', icon: 'terminal' }
	];
</script>


<PageTimingReporter />

<div class="flex min-h-screen flex-col">
	<NavBar
		title="THE BIN"
		items={navItems}
		user={data.user}
		registrationEnabled={data.siteSettings.registrationEnabled}
	/>
	<main class="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-14">
		{@render children()}
	</main>
	<SiteFooter />
</div>
