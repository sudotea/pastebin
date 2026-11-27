<script lang="ts">
	import LanguageIcon from '#lib/components/LanguageIcon.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import PageMeta from '#lib/components/PageMeta.svelte';
	import FaqItem from '#lib/components/info/FaqItem.svelte';
	import FeatureCard from '#lib/components/info/FeatureCard.svelte';
	import InfoSection from '#lib/components/info/InfoSection.svelte';
	import { buildFaq, features, steps } from '#lib/infoContent.ts';
	import { codeLanguages } from '#lib/languages.ts';
	import { formatBytes, maxContentBytes } from '#lib/limits.ts';
	import { sourceCodeUrl } from '#lib/site.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	let maxImageSize = $derived(formatBytes(data.siteSettings.maxImageBytes));
	let faq = $derived(buildFaq(maxImageSize));
	let limits = $derived([
		{ value: formatBytes(maxContentBytes), label: 'per text bin' },
		{ value: maxImageSize, label: 'per image' },
		{ value: '20', label: 'new bins per minute' }
	]);
</script>

<PageMeta
	title="Info"
	description="What THE BIN can do: share code in 19 languages, share images, manage your bins and use the API."
/>

<div class="space-y-16">
	<header class="grid items-center gap-8 md:grid-cols-[1fr_auto]">
		<div class="space-y-5 text-center md:text-left">
			<p class="text-sm font-semibold tracking-wide text-ink-subtle uppercase">About</p>
			<h1 class="text-4xl font-bold tracking-tight sm:text-5xl">Share code without the fuss</h1>
			<p class="max-w-xl text-lg text-ink-muted md:max-w-none">
				THE BIN is a simple place to share snippets. Paste some code, save it, and send the link. No
				account needed.
			</p>
			<div class="flex flex-wrap justify-center gap-3 md:justify-start">
				<a href="/" class="button-primary">
					<Icon name="plus" size={16} />
					Create a bin
				</a>
				<a href="/api" class="button-secondary">
					<Icon name="terminal" size={16} />
					API docs
				</a>
				<a href={sourceCodeUrl} class="button-secondary" target="_blank" rel="noopener noreferrer">
					<Icon name="github" size={16} />
					GitHub
				</a>
			</div>
		</div>
		<img
			src="/BinChan.png"
			alt="BinChan, the BIN mascot"
			class="mx-auto w-40 md:w-52"
			width="208"
			height="208"
		/>
	</header>

	<InfoSection id="how-it-works" title="How it works">
		<ol class="grid gap-4 sm:grid-cols-3">
			{#each steps as step, index (step.title)}
				<li class="card space-y-2 p-5">
					<span
						class="flex size-8 items-center justify-center rounded-md bg-accent font-mono text-sm font-bold text-accent-ink"
						>{index + 1}</span
					>
					<h3 class="font-semibold">{step.title}</h3>
					<p class="text-sm text-ink-muted">{step.text}</p>
				</li>
			{/each}
		</ol>
	</InfoSection>

	<InfoSection id="features" title="Features" subtitle="Everything you need to share a snippet, nothing you don't.">
		<div class="grid gap-4 sm:grid-cols-2">
			{#each features as feature (feature.title)}
				<FeatureCard icon={feature.icon} title={feature.title} text={feature.text} />
			{/each}
		</div>
	</InfoSection>

	<InfoSection id="languages" title="Supported languages">
		<div class="flex flex-wrap gap-2">
			{#each codeLanguages as language (language.id)}
				<span
					class="inline-flex items-center gap-2 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-sm"
				>
					<LanguageIcon languageId={language.id} />
					{language.label}
				</span>
			{/each}
		</div>
	</InfoSection>

	<InfoSection id="limits" title="Limits" subtitle="Set by the site admin to keep things fast and fair.">
		<div class="grid gap-4 sm:grid-cols-3">
			{#each limits as limit (limit.label)}
				<div class="card p-5 text-center">
					<p class="text-3xl font-bold tabular-nums">{limit.value}</p>
					<p class="mt-1 text-sm text-ink-muted">{limit.label}</p>
				</div>
			{/each}
		</div>
	</InfoSection>

	<InfoSection id="faq" title="Questions">
		<div class="card divide-y divide-line overflow-hidden">
			{#each faq as item (item.question)}
				<FaqItem question={item.question} answer={item.answer} />
			{/each}
		</div>
	</InfoSection>

	<InfoSection id="open-source" title="Open source">
		<div class="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
			<p class="text-ink-muted">
				THE BIN is open source. Read the code, report a bug or suggest a feature on GitHub.
			</p>
			<a
				href={sourceCodeUrl}
				class="button-secondary shrink-0"
				target="_blank"
				rel="noopener noreferrer"
			>
				<Icon name="github" size={16} />
				SirBlobby/pastebin
				<Icon name="external" size={14} />
			</a>
		</div>
	</InfoSection>

	<section class="card flex flex-col items-center gap-4 p-8 text-center sm:flex-row sm:justify-between sm:text-left">
		<div>
			<h2 class="text-xl font-bold">Ready to paste?</h2>
			<p class="text-ink-muted">It only takes a few seconds.</p>
		</div>
		<a href="/" class="button-primary">
			<Icon name="plus" size={16} />
			Create a bin
		</a>
	</section>
</div>
