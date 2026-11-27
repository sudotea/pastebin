<script lang="ts">
	import PanelLayout from '#lib/components/PanelLayout.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const adminLinks = [
		{ title: 'Overview', href: '/admin', icon: 'layout' },
		{ title: 'Users', href: '/admin/users', icon: 'user' },
		{ title: 'Bins', href: '/admin/bins', icon: 'file' },
		{ title: 'Storage', href: '/admin/storage', icon: 'chart' },
		{ title: 'Monitors', href: '/admin/monitors', icon: 'clock' },
		{ title: 'Tools', href: '/admin/tools', icon: 'terminal' },
		{ title: 'Settings', href: '/admin/settings', icon: 'settings' }
	] as const;
</script>

<PanelLayout label="Admin panel" links={[...adminLinks]}>
	{@render children()}
</PanelLayout>
