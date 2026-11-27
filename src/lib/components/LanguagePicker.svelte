<script lang="ts">
	import LanguageIcon from './LanguageIcon.svelte';
	import { tick } from 'svelte';
	import { dismissable } from '#lib/actions/dismissable.ts';
	import Icon from './Icon.svelte';
	import { getLanguage, type LanguageId, type languages } from '#lib/languages.ts';

	type LanguageOption = (typeof languages)[number];

	interface Props {
		value: LanguageId;
		options: readonly LanguageOption[];
		name: string;
	}

	let { value = $bindable(), options, name }: Props = $props();

	const listId = `language-list-${Math.random().toString(36).slice(2, 8)}`;

	let isOpen = $state(false);
	let searchText = $state('');
	let highlightedIndex = $state(0);
	let searchInput = $state<HTMLInputElement>();
	let listElement = $state<HTMLUListElement>();

	let selectedLanguage = $derived(getLanguage(value));
	let filteredOptions = $derived(
		options.filter((option) =>
			`${option.label} ${option.id}`.toLowerCase().includes(searchText.trim().toLowerCase())
		)
	);

	async function open() {
		isOpen = true;
		searchText = '';
		highlightedIndex = Math.max(0, options.findIndex((option) => option.id === value));
		await tick();
		searchInput?.focus();
		scrollHighlightedIntoView();
	}

	function close() {
		isOpen = false;
	}

	function choose(option: LanguageOption) {
		value = option.id;
		close();
	}

	function scrollHighlightedIntoView() {
		const highlightedItem = listElement?.querySelector(`[data-index="${highlightedIndex}"]`);
		highlightedItem?.scrollIntoView({ block: 'nearest' });
	}

	function moveHighlight(step: number) {
		if (filteredOptions.length === 0) return;
		highlightedIndex = (highlightedIndex + step + filteredOptions.length) % filteredOptions.length;
		tick().then(scrollHighlightedIntoView);
	}

	function handleSearchKeyDown(event: KeyboardEvent) {
		const keyActions: Record<string, () => void> = {
			ArrowDown: () => moveHighlight(1),
			ArrowUp: () => moveHighlight(-1),
			Home: () => moveHighlight(-highlightedIndex),
			End: () => moveHighlight(filteredOptions.length - 1 - highlightedIndex),
			Enter: () => {
				const option = filteredOptions[highlightedIndex];
				if (option) choose(option);
			},
			Tab: close
		};
		const action = keyActions[event.key];
		if (!action) return;
		if (event.key !== 'Tab') event.preventDefault();
		action();
	}

	function handleSearchInput() {
		highlightedIndex = 0;
	}
</script>

<div class="relative sm:w-48" use:dismissable={close}>
	<input type="hidden" {name} {value} />

	<button
		type="button"
		class="field flex items-center gap-2 text-left"
		aria-haspopup="listbox"
		aria-expanded={isOpen}
		aria-label="Language: {selectedLanguage.label}"
		onclick={() => (isOpen ? close() : open())}
	>
		<LanguageIcon languageId={selectedLanguage.id} />
		<span class="flex-1 truncate">{selectedLanguage.label}</span>
		<span class={['text-ink-subtle transition', isOpen && 'rotate-180']}>
			<Icon name="chevronDown" size={16} />
		</span>
	</button>

	{#if isOpen}
		<div
			class="absolute right-0 z-40 mt-1.5 w-full min-w-60 overflow-hidden rounded-md border border-line bg-surface"
		>
			<div class="flex items-center gap-2 border-b border-line px-3">
				<span class="text-ink-subtle"><Icon name="search" size={16} /></span>
				<input
					bind:this={searchInput}
					bind:value={searchText}
					type="text"
					class="w-full border-0 bg-transparent px-0 py-2.5 text-base text-ink placeholder:text-ink-subtle focus:ring-0 sm:text-sm"
					placeholder="Search languages"
					role="combobox"
					aria-controls={listId}
					aria-expanded="true"
					aria-activedescendant={filteredOptions[highlightedIndex]
						? `${listId}-${filteredOptions[highlightedIndex].id}`
						: undefined}
					autocomplete="off"
					oninput={handleSearchInput}
					onkeydown={handleSearchKeyDown}
				/>
			</div>

			<ul bind:this={listElement} id={listId} role="listbox" class="max-h-72 overflow-y-auto p-1">
				{#each filteredOptions as option, index (option.id)}
					<li
						id="{listId}-{option.id}"
						role="option"
						aria-selected={option.id === value}
						tabindex="-1"
						data-index={index}
						class={[
							'flex cursor-pointer items-center gap-2.5 rounded px-2.5 py-1.5 text-sm',
							index === highlightedIndex ? 'bg-surface-raised text-ink' : 'text-ink-muted'
						]}
						onpointermove={() => (highlightedIndex = index)}
						onclick={() => choose(option)}
						onkeydown={(event) => event.key === 'Enter' && choose(option)}
					>
						<LanguageIcon languageId={option.id} />
						<span class="flex-1">{option.label}</span>
						<span class="font-mono text-xs text-ink-subtle">{option.id}</span>
						{#if option.id === value}
							<span class="text-accent-text"><Icon name="check" size={14} /></span>
						{/if}
					</li>
				{:else}
					<li class="px-2.5 py-6 text-center text-sm text-ink-subtle">No languages found</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
