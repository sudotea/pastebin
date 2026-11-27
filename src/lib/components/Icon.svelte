<script lang="ts" module>
	const icons = {
		alert: 'lucide:circle-alert',
		arrowRight: 'lucide:arrow-right',
		chart: 'lucide:bar-chart-3',
		clock: 'lucide:clock',
		flame: 'lucide:flame',
		fork: 'lucide:copy-plus',
		key: 'lucide:key-round',
		layout: 'lucide:layout-dashboard',
		qr: 'lucide:qr-code',
		settings: 'lucide:settings',
		check: 'lucide:check',
		chevronDown: 'lucide:chevron-down',
		close: 'lucide:x',
		code: 'lucide:code',
		copy: 'lucide:copy',
		download: 'lucide:download',
		external: 'lucide:external-link',
		eye: 'lucide:eye',
		file: 'lucide:file',
		github: 'mdi:github',
		image: 'lucide:image',
		info: 'lucide:info',
		link: 'lucide:link',
		list: 'lucide:list',
		lock: 'lucide:lock',
		logout: 'lucide:log-out',
		menu: 'lucide:menu',
		monitor: 'lucide:monitor',
		moon: 'lucide:moon',
		pencil: 'lucide:pencil',
		phone: 'lucide:smartphone',
		plus: 'lucide:plus',
		search: 'lucide:search',
		shield: 'lucide:shield',
		sun: 'lucide:sun',
		terminal: 'lucide:terminal',
		trash: 'lucide:trash-2',
		upload: 'lucide:upload',
		user: 'lucide:user'
	} as const;

	export type IconName = keyof typeof icons;
</script>

<script lang="ts">
	import Iconify from '@iconify/svelte';

	let { name, size = 18 }: { name: IconName; size?: number } = $props();
</script>

<span
	class="inline-flex shrink-0 items-center justify-center"
	style:width="{size}px"
	style:height="{size}px"
	aria-hidden="true"
>
	<Iconify icon={icons[name]} width={size} height={size} />
</span>
