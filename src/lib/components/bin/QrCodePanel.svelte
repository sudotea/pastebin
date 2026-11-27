<script lang="ts">
	import { renderSVG } from 'uqr';
	import CopyButton from '../CopyButton.svelte';
	import Icon from '../Icon.svelte';

	let { url, fileName, onClose }: { url: string; fileName: string; onClose: () => void } = $props();

	let qrSvg = $derived(
		renderSVG(url, { pixelSize: 8, border: 2, whiteColor: '#ffffff', blackColor: '#222831' })
	);

	function downloadQrCode() {
		const downloadUrl = URL.createObjectURL(new Blob([qrSvg], { type: 'image/svg+xml' }));
		const link = document.createElement('a');
		link.href = downloadUrl;
		link.download = `${fileName}-qr.svg`;
		link.click();
		URL.revokeObjectURL(downloadUrl);
	}
</script>

<div class="card flex flex-col items-center gap-5 p-5 sm:flex-row">
	<div class="w-36 shrink-0 overflow-hidden rounded-md bg-white" aria-hidden="true">
		{@html qrSvg}
	</div>
	<div class="min-w-0 flex-1 space-y-3 text-center sm:text-left">
		<div class="space-y-1">
			<h2 class="font-semibold">Open on your phone</h2>
			<p class="text-sm text-ink-muted">Point a phone camera at the code.</p>
		</div>
		<code class="block truncate rounded bg-surface-raised px-2 py-1.5 font-mono text-xs text-ink-muted">{url}</code>
		<div class="flex flex-wrap justify-center gap-2 sm:justify-start">
			<CopyButton text={url} label="Copy link" />
			<button type="button" class="button-secondary" onclick={downloadQrCode}>
				<Icon name="download" size={16} />
				Download
			</button>
		</div>
	</div>
	<button type="button" class="button-ghost self-start px-2" aria-label="Close QR code" onclick={onClose}>
		<Icon name="close" size={16} />
	</button>
</div>
