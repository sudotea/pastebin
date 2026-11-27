<script lang="ts">
	import LanguageIcon from './LanguageIcon.svelte';
	import { getLanguage, type LanguageId } from '#lib/languages.ts';

	let { languageId }: { languageId: LanguageId } = $props();

	let language = $derived(getLanguage(languageId));
</script>

<span
	class="inline-flex items-center gap-1.5 rounded border border-line-strong bg-surface-raised px-2 py-0.5 text-xs font-medium text-ink"
>
	<LanguageIcon languageId={language.id} size={14} />
	{language.label}
</span>
