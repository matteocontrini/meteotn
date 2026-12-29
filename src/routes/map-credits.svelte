<script lang="ts" module>
	export interface MapSource {
		label: string;
		links: { name: string; url: string }[];
	}
</script>

<script lang="ts">
	import { resolve } from '$app/paths';

	interface Props {
		/** Sources of the images on the map */
		sources: MapSource[];
		isOpen: boolean;
	}

	let { sources, isOpen = $bindable() }: Props = $props();

	const OPEN_MAP_TILES = { name: 'OpenMapTiles', url: 'https://www.openmaptiles.org/' };
	const OPEN_STREET_MAP = {
		name: 'OpenStreetMap',
		url: 'https://www.openstreetmap.org/copyright'
	};
	const MAP_SOURCES: MapSource[] = [
		{
			label: 'Mappa di base',
			links: [
				{ name: 'OpenFreeMap', url: 'https://openfreemap.org' },
				OPEN_MAP_TILES,
				OPEN_STREET_MAP
			]
		},
		{
			label: 'Confini del Trentino',
			links: [{ name: 'ISTAT', url: 'https://www.istat.it/note-legali/' }]
		}
	];

	const panelId = $props.id();
	let button: HTMLButtonElement;

	function handleKeydown(event: KeyboardEvent) {
		if (!isOpen || event.key !== 'Escape') return;
		// Close only the panel, not the enlarged map
		event.preventDefault();
		isOpen = false;
		button.focus();
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<div
	class="pointer-events-auto relative ml-auto rounded-[5px] bg-surface/85 pr-6 pl-1.5 whitespace-nowrap text-muted"
>
	<!-- The licenses of these two sources require a credit that is always visible -->
	<p class="text-[11px] leading-5">
		<a href={OPEN_MAP_TILES.url}>{OPEN_MAP_TILES.name}</a>,
		<a href={OPEN_STREET_MAP.url}>{OPEN_STREET_MAP.name}</a>
	</p>
	<button
		bind:this={button}
		type="button"
		aria-label="Fonti dei dati"
		aria-expanded={isOpen}
		aria-controls={panelId}
		onclick={() => (isOpen = !isOpen)}
		class="absolute -right-2 -bottom-2 flex h-11 w-9 cursor-pointer items-end justify-end rounded-lg pr-[11px] pb-[11px] text-ink -outline-offset-3 focus-visible:outline-3 focus-visible:outline-rain"
	>
		<svg
			aria-hidden="true"
			viewBox="0 0 18 18"
			fill="none"
			stroke="currentColor"
			stroke-width="1.8"
			stroke-linecap="round"
			class="size-3.5"
		>
			<circle cx="9" cy="9" r="7.2" />
			<path d="M9 8.4v4.4M9 5.3v.1" />
		</svg>
	</button>
	<div
		id={panelId}
		hidden={!isOpen}
		class="absolute right-0 bottom-full mb-2 w-[346px] max-w-[calc(100cqw-16px)] rounded-[10px] bg-raised px-3.5 py-3 text-[13px] leading-[18px] whitespace-normal shadow-md"
	>
		<dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2">
			{#each [...sources, ...MAP_SOURCES] as { label, links } (label)}
				<dt>{label}</dt>
				<dd class="text-ink">
					{#each links as { name, url }, index (url)}
						{index > 0 ? ', ' : ''}<a
							href={url}
							class="underline underline-offset-2 hover:text-rain">{name}</a
						>
					{/each}
				</dd>
			{/each}
		</dl>
		<p class="mt-2.5 border-t border-hairline pt-2.5">
			<a href={resolve('/fonti')} class="underline underline-offset-2 hover:text-rain"
				>Fonti dei dati</a
			>
		</p>
	</div>
</div>
