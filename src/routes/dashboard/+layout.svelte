<script lang="ts">
	import PanelLayout from '#lib/components/PanelLayout.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const dashboardLinks = [
		{ title: 'Overview', href: '/dashboard', icon: 'layout' },
		{ title: 'My bins', href: '/dashboard/bins', icon: 'list' },
		{ title: 'API keys', href: '/dashboard/api-keys', icon: 'key' },
		{ title: 'Account', href: '/dashboard/account', icon: 'user' }
	] as const;
</script>

<PanelLayout label="Your dashboard" links={[...dashboardLinks]}>
	{@render children()}
</PanelLayout>
