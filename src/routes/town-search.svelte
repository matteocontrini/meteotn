<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Town } from '#lib/types.ts';
	import { getRecentTowns } from '#lib/recent-towns.ts';
	import ArrowIcon from './arrow-icon.svelte';

	interface Props {
		/** The town of the page, or undefined on the page with all towns */
		town?: Town;
		towns: Town[];
	}

	let { town, towns }: Props = $props();

	let query = $state('');
	let isOpen = $state(false);
	let activeIndex = $state(0);
	let recentTowns = $state.raw<Town[]>([]);
	let dialogElement: HTMLDialogElement;
	let inputElement: HTMLInputElement;

	let normalizedQuery = $derived(normalize(query.trim()));
	let hasQuery = $derived(normalizedQuery.length >= 2);
	let nearbyTowns = $derived(
		(town?.nearbyTowns ?? [])
			.toSorted((a, b) => a.distance - b.distance)
			.map(({ id }) => towns.find((other) => other.id === id))
			.filter((other) => other !== undefined)
	);
	let results = $derived.by((): Town[] => {
		if (hasQuery) {
			return towns
				.map((result) => ({ result, rank: getRank(result.name) }))
				.filter(({ rank }) => rank !== null)
				.sort((a, b) => a.rank! - b.rank! || a.result.name.localeCompare(b.result.name, 'it'))
				.map(({ result }) => result);
		}
		return recentTowns.length > 0 ? recentTowns : nearbyTowns;
	});
	let hasAllTownsLink = $derived(!hasQuery && town !== undefined);
	let optionCount = $derived(results.length + (hasAllTownsLink ? 1 : 0));
	let hasPanel = $derived(isOpen && (hasQuery || optionCount > 0));

	function normalize(text: string): string {
		return text
			.toLowerCase()
			.normalize('NFD')
			.replace(/\p{Diacritic}/gu, '');
	}

	// Rank names that start with the query first, then names with a word that starts with it
	function getRank(name: string): number | null {
		const normalizedName = normalize(name);
		if (normalizedName.startsWith(normalizedQuery)) return 0;
		if (normalizedName.includes(` ${normalizedQuery}`)) return 1;
		return normalizedName.includes(normalizedQuery) ? 2 : null;
	}

	function splitMatch(name: string): [string, string, string] {
		if (!hasQuery) return [name, '', ''];
		const start = normalize(name).indexOf(normalizedQuery);
		const end = start + normalizedQuery.length;
		return [name.slice(0, start), name.slice(start, end), name.slice(end)];
	}

	function loadRecentTowns() {
		recentTowns = getRecentTowns()
			.filter((slug) => slug !== town?.slug)
			.map((slug) => towns.find((other) => other.slug === slug))
			.filter((other) => other !== undefined);
	}

	function open() {
		if (isOpen) return;
		loadRecentTowns();
		activeIndex = 0;
		isOpen = true;
	}

	function openDialog() {
		loadRecentTowns();
		query = '';
		dialogElement.showModal();
	}

	function close() {
		isOpen = false;
		query = '';
		dialogElement.close();
	}

	function clearQuery(input: HTMLInputElement | null | undefined) {
		query = '';
		activeIndex = 0;
		input?.focus();
	}

	function goToTown(slug: string) {
		goto(resolve('/[town]', { town: slug }));
	}

	beforeNavigate(({ shallow, type }) => {
		if (shallow && type === 'goto') return;

		close();
		inputElement.blur();
	});

	function handleInput() {
		activeIndex = 0;
		isOpen = true;
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') {
			close();
		} else if (event.key === 'Enter') {
			if (!isOpen) return;
			const result = results[activeIndex];
			if (result) goToTown(result.slug);
			else if (hasAllTownsLink) goto(resolve('/localita'));
		} else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			if (!isOpen) return open();

			const step = event.key === 'ArrowDown' ? 1 : -1;
			activeIndex = Math.max(0, Math.min(optionCount - 1, activeIndex + step));
			document.getElementById(`town-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
		}
	}
</script>

{#snippet searchIcon(className: string)}
	<svg
		aria-hidden="true"
		viewBox="0 0 18 18"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		class={['shrink-0', className]}
	>
		<circle cx="7.5" cy="7.5" r="5.5" />
		<path d="m12 12 4 4" />
	</svg>
{/snippet}

{#snippet clearButton()}
	{#if query !== ''}
		<button
			type="button"
			aria-label="Cancella il testo"
			onclick={(event) =>
				clearQuery(event.currentTarget.closest('label, div')?.querySelector('input'))}
			class="-mr-2 flex size-8 shrink-0 cursor-pointer items-center justify-center text-muted"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 14 14"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				class="size-3.5"
			>
				<path d="m2 2 10 10M12 2 2 12" />
			</svg>
		</button>
	{/if}
{/snippet}

{#snippet resultContent(result: Town)}
	{const [before, match, after] = $derived(splitMatch(result.name))}
	<span>{before}<strong class="font-bold">{match}</strong>{after}</span>
	<span class="shrink-0 text-muted tabular-nums">{result.elevation} m</span>
{/snippet}

{#snippet listLabel()}
	{#if !hasQuery && results.length > 0}
		<p class="px-3 pt-2 pb-1.5 text-sm text-muted">
			{recentTowns.length > 0 ? 'Recenti' : 'Località vicine'}
		</p>
	{/if}
{/snippet}

{#snippet noResults()}
	{#if hasQuery && results.length === 0}
		<div class="p-3" role="status">
			<p class="font-semibold">Nessuna località trovata</p>
			<p class="text-[15px] text-muted">Prova con un'altra località del Trentino.</p>
		</div>
	{/if}
{/snippet}

<!-- Desktop: input with a panel -->
<div class="relative hidden w-[340px] shrink-0 md:block">
	<div
		class={[
			'flex h-[46px] items-center gap-2.5 rounded-[10px] bg-surface px-3.5 focus-within:ring-2 focus-within:ring-rain',
			{ 'ring-2 ring-rain': isOpen }
		]}
	>
		{@render searchIcon('size-[18px] text-muted')}
		<input
			bind:this={inputElement}
			bind:value={query}
			type="text"
			role="combobox"
			aria-label="Cerca una località"
			aria-expanded={hasPanel}
			aria-controls="town-results"
			aria-activedescendant={hasPanel && optionCount > 0 ? `town-${activeIndex}` : undefined}
			autocomplete="off"
			placeholder="Cerca una località"
			class="w-full min-w-0 outline-none placeholder:text-muted"
			onfocus={open}
			onclick={open}
			onblur={() => (isOpen = false)}
			oninput={handleInput}
			onkeydown={handleKeydown}
		/>
		{@render clearButton()}
	</div>

	{#if hasPanel}
		<!-- Keep the focus in the input when the user clicks the panel -->
		<div
			role="presentation"
			onmousedown={(event) => event.preventDefault()}
			class="absolute inset-x-0 top-full z-10 mt-2 max-h-[372px] overflow-y-auto rounded-xl bg-raised p-1.5 shadow-[0_14px_36px_rgb(18_48_61/0.22)] dark:shadow-black/50"
		>
			{@render listLabel()}
			<!-- Don't preload on hover, because each preload fetches a forecast -->
			<div id="town-results" role="listbox" aria-label="Località" data-sveltekit-preload-data="tap">
				{#each results as result, index (result.slug)}
					<a
						href={resolve('/[town]', { town: result.slug })}
						id="town-{index}"
						role="option"
						tabindex="-1"
						aria-selected={index === activeIndex}
						onpointermove={() => (activeIndex = index)}
						class={[
							'flex min-h-11 w-full items-center justify-between gap-4 rounded-[7px] px-3 py-1 text-left',
							{ 'bg-rain/10 dark:bg-rain/20': index === activeIndex }
						]}
					>
						{@render resultContent(result)}
					</a>
				{/each}
				{#if hasAllTownsLink}
					<div role="presentation" class="mt-1.5 border-t border-hairline pt-1.5">
						<a
							href={resolve('/localita')}
							id="town-{results.length}"
							role="option"
							tabindex="-1"
							aria-selected={activeIndex === results.length}
							onpointermove={() => (activeIndex = results.length)}
							class={[
								'flex min-h-11 items-center justify-between gap-4 rounded-[7px] px-3 py-1 font-semibold',
								{ 'bg-rain/10 dark:bg-rain/20': activeIndex === results.length }
							]}
						>
							Tutte le località
							<ArrowIcon />
						</a>
					</div>
				{/if}
			</div>
			{@render noResults()}
		</div>
	{/if}
</div>

<!-- Phone: button that opens a full screen -->
<button
	type="button"
	aria-label="Cerca una località"
	onclick={openDialog}
	class="flex size-[46px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] bg-surface md:hidden"
>
	{@render searchIcon('size-5')}
</button>

<dialog
	bind:this={dialogElement}
	aria-label="Cerca una località"
	class="m-0 h-dvh max-h-none w-full max-w-none flex-col gap-3 bg-surface px-3 py-5 text-ink open:flex md:hidden"
>
	<div class="flex items-center gap-1">
		<div
			class="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] bg-rain/10 px-3 focus-within:ring-2 focus-within:ring-rain dark:bg-raised"
		>
			{@render searchIcon('size-[18px] text-muted')}
			<input
				bind:value={query}
				type="text"
				aria-label="Cerca una località"
				autocomplete="off"
				placeholder="Cerca una località"
				class="w-full min-w-0 outline-none placeholder:text-muted"
				onkeydown={(event) => {
					if (event.key === 'Enter' && results[0]) goToTown(results[0].slug);
				}}
			/>
			{@render clearButton()}
		</div>
		<button type="button" onclick={close} class="h-12 cursor-pointer pr-2 pl-3 font-semibold">
			Chiudi
		</button>
	</div>
	<div
		data-sveltekit-preload-data="tap"
		class="min-h-0 flex-1 overflow-y-auto overscroll-contain text-[17px]"
	>
		{@render listLabel()}
		{#each results as result (result.slug)}
			<a
				href={resolve('/[town]', { town: result.slug })}
				class="flex min-h-13 w-full items-center justify-between gap-4 rounded-[7px] px-3 py-1 text-left active:bg-rain/10 dark:active:bg-rain/20"
			>
				{@render resultContent(result)}
			</a>
		{/each}
		{#if hasAllTownsLink}
			<a
				href={resolve('/localita')}
				class="mt-1.5 flex min-h-14 items-center justify-between gap-4 border-t border-hairline px-3 py-1 font-semibold active:bg-rain/10 dark:active:bg-rain/20"
			>
				Tutte le località
				<ArrowIcon />
			</a>
		{/if}
		{@render noResults()}
	</div>
</dialog>
