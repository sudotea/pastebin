<script lang="ts" module>
	import { siteName } from '#lib/site.ts';
	export { siteName };
	export const defaultDescription = 'Paste code or upload an image, save it, and share the link.';
</script>

<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		title?: string;
		description?: string;
		imagePath?: string;
		imageAlt?: string;
		type?: 'website' | 'article';
		noIndex?: boolean;
	}

	let {
		title,
		description = defaultDescription,
		imagePath = '/BinChan.png',
		imageAlt = 'BinChan, the BIN mascot',
		type = 'website',
		noIndex = false
	}: Props = $props();

	let fullTitle = $derived(title ? `${title} - ${siteName}` : siteName);
	let shortDescription = $derived(
		description.length > 200 ? `${description.slice(0, 197).trimEnd()}...` : description
	);
	let canonicalUrl = $derived(`${page.url.origin}${page.url.pathname}`);
	let imageUrl = $derived(new URL(imagePath, page.url.origin).toString());
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={shortDescription} />
	<meta name="robots" content={noIndex ? 'noindex, nofollow' : 'index, follow'} />
	<link rel="canonical" href={canonicalUrl} />

	<meta property="og:site_name" content={siteName} />
	<meta property="og:type" content={type} />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={shortDescription} />
	<meta property="og:url" content={canonicalUrl} />
	<meta property="og:image" content={imageUrl} />
	<meta property="og:image:alt" content={imageAlt} />

	<meta name="twitter:card" content="summary" />
	<meta name="twitter:title" content={fullTitle} />
	<meta name="twitter:description" content={shortDescription} />
	<meta name="twitter:image" content={imageUrl} />
	<meta name="twitter:image:alt" content={imageAlt} />
</svelte:head>
