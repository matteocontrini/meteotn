<script lang="ts" generics="T extends MapImage">
	import { goto } from '$app/navigation';
	import type { Town } from '#lib/types.ts';
	import { getDateKey, formatHour } from '#lib/forecast.ts';
	import { createMap, getZoomLimits, zoomBy } from '#lib/map/create-map.ts';
	import type { ImagePlayer } from '#lib/map/image-player.svelte.ts';
	import type { Bounds, MapImage } from '#lib/map/layer.ts';
	import { setPlaces, setPlacesTheme, setPlacesVisible } from '#lib/map/places.ts';
	import { setMapTheme, type MapTheme } from '#lib/map/theme.ts';
	import type { LayerSpecification, Map } from 'maplibre-gl';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import LoadingLabel from './loading-label.svelte';
	import MapCredits, { type MapSource } from './map-credits.svelte';
	import MapRuler from './map-ruler.svelte';

	interface Props {
		town: Town;
		title: string;
		player: ImagePlayer<T>;
		theme: MapTheme;
		/** Area of the initial view */
		bounds: Bounds;
		/** Area where the user can move the map */
		maxBounds: Bounds;
		maxZoom: number;
		/** Zoom level where the name of Trento appears */
		trentoMinZoom?: number;
		/** Sources of the images */
		sources: MapSource[];
		legend?: Snippet;
	}

	let {
		town,
		title,
		player,
		theme,
		bounds,
		maxBounds,
		maxZoom,
		trentoMinZoom = 0,
		sources,
		legend
	}: Props = $props();

	const DAY = 24 * 60 * 60 * 1000;

	let dialog: HTMLDialogElement;
	let mapElement: HTMLDivElement;
	let expandButton = $state<HTMLButtonElement>();
	let playButton = $state<HTMLButtonElement>();
	let ruler = $state<ReturnType<typeof MapRuler>>();
	let map = $state.raw<Map>();
	let hasMapError = $state(false);
	/** Layers of the map with their original colors */
	let lightLayers = $state.raw<LayerSpecification[]>([]);
	let zoomLimits = $state.raw({ canZoomIn: true, canZoomOut: true });
	// Don't use page.state, because SvelteKit clears it when the page refreshes the forecast
	let isExpanded = $state(false);
	let isCollapsing = false;
	let areCreditsOpen = $state(false);

	$effect(() => player.syncLayer());
	$effect(() => {
		if (!map || lightLayers.length === 0) return;
		setMapTheme(map, lightLayers, theme);
		setPlacesTheme(map, theme);
	});
	$effect(() => {
		if (map && lightLayers.length > 0) setPlaces(map, lightLayers, town);
	});
	$effect(() => {
		if (!map || lightLayers.length === 0) return;
		// The small satellite map shows all of Europe
		setPlacesVisible(map, isExpanded || theme !== 'satellite');
	});

	onMount(() => {
		let newMap: Map;
		try {
			newMap = createMap({
				container: mapElement,
				layer: player.layer,
				bounds,
				padding: getPadding(),
				maxBounds,
				maxZoom,
				trentoMinZoom,
				onload: (layers) => (lightLayers = layers)
			});
		} catch (error) {
			console.error(error);
			hasMapError = true;
			return;
		}
		const updateZoomLimits = () => (zoomLimits = getZoomLimits(newMap, maxBounds, maxZoom));
		newMap.getCanvas().addEventListener('mousedown', keepFocus);
		newMap.on('zoom', updateZoomLimits);
		newMap.on('resize', updateZoomLimits);
		map = newMap;
		const stopPlayer = player.start(() => ruler?.release());
		return () => {
			stopPlayer();
			newMap.remove();
		};
	});

	$effect(() => player.animate());

	/** On small maps, leave space for the button at the top and the legend at the bottom */
	function getPadding() {
		const space = legend && mapElement.clientWidth < 560 ? 28 : 0;
		return { top: space, right: 0, bottom: space, left: 0 };
	}

	function formatAge(minutes: number): string {
		if (minutes < 60) return `${minutes} min fa`;
		const rest = minutes % 60 === 0 ? '' : ` ${minutes % 60} min`;
		return `${Math.floor(minutes / 60)} h${rest} fa`;
	}

	function getDescription(): string {
		const { time, now, latest, isForecast, minutesAgo } = player;
		if (!isForecast) return time === latest ? 'ultima immagine' : formatAge(minutesAgo);
		const day = getDateKey(new Date(time));
		if (day === getDateKey(new Date(now))) return 'previsione';
		return day === getDateKey(new Date(now + DAY)) ? 'domani' : 'dopodomani';
	}

	/** Play or pause with the space key, and change image with the arrow keys */
	function handleKeydown(event: KeyboardEvent) {
		const hasModifier = event.altKey || event.ctrlKey || event.metaKey;
		if (event.defaultPrevented || hasModifier || player.images.length === 0) return;
		const target = event.target as Element;

		if (event.key === ' ' && !target.closest('button, a')) {
			event.preventDefault();
			if (!event.repeat) player.togglePlay();
		}
		// The arrow keys move the map when it has the focus
		if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !mapElement.contains(target)) {
			event.preventDefault();
			ruler?.moveBy(event.key === 'ArrowLeft' ? -1 : 1);
		}
	}

	/** Keep the focus on the play button after a click, so that the keys control the images */
	function keepFocus(event: MouseEvent) {
		event.preventDefault();
	}

	// The same element is a part of the page or a modal dialog, so that the map isn't created twice
	$effect(() => {
		if (isExpanded) {
			dialog.open = false;
			dialog.showModal();
			untrack(() => playButton)?.focus();
			map?.resize();
			return;
		}
		// The browser can close the modal dialog by itself, for example with the Esc key
		if (dialog.open && !dialog.matches(':modal')) return;
		dialog.close();
		dialog.open = true;
		void tick().then(() => {
			map?.resize();
			map?.fitBounds(bounds, { padding: getPadding(), animate: false });
			expandButton?.focus({ preventScroll: true });
		});
	});

	// Without the button that opens it, the small map is only a picture
	$effect(() => {
		if (map) map.getCanvas().tabIndex = isExpanded ? 0 : -1;
	});

	function expand() {
		void player.requestHistory();
		// Add a history entry, so that the back button closes the map
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- the URL stays the same
		void goto('', { shallow: true });
		isExpanded = true;
		areCreditsOpen = false;
	}

	function collapse() {
		// The Esc key can call this twice before the history changes
		if (!isExpanded || isCollapsing) return;
		isCollapsing = true;
		history.back();
	}

	function handlePopState() {
		isExpanded = false;
		isCollapsing = false;
		areCreditsOpen = false;
	}
</script>

<svelte:window onpopstate={handlePopState} />

<dialog
	bind:this={dialog}
	open
	aria-label={title}
	oncancel={(event) => {
		event.preventDefault();
		collapse();
	}}
	onclose={collapse}
	onkeydown={handleKeydown}
	class={[
		'@container flex max-h-none max-w-none flex-col overflow-hidden p-0 text-ink',
		isExpanded
			? 'fixed inset-0 m-0 h-dvh w-full bg-mist'
			: 'static m-0 size-full rounded-[14px] bg-surface'
	]}
>
	<div class="relative min-h-0 flex-1">
		{#if isExpanded}
			<button
				type="button"
				onclick={collapse}
				class="absolute top-3 right-3 z-10 flex h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-raised pr-4 pl-3 font-semibold shadow-md"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
					class="size-4"
				>
					<path d="M3 3l10 10M13 3 3 13" />
				</svg>
				Chiudi
			</button>
			<div
				class="absolute right-3 bottom-12 z-10 flex flex-col divide-y divide-hairline overflow-hidden rounded-[10px] bg-raised text-[22px] shadow-md"
			>
				<button
					type="button"
					aria-label="Aumenta lo zoom"
					disabled={!zoomLimits.canZoomIn}
					onmousedown={keepFocus}
					onclick={() => map && zoomBy(map, 1, town)}
					class="size-11 cursor-pointer disabled:cursor-default disabled:opacity-35"
				>
					+
				</button>
				<button
					type="button"
					aria-label="Riduci lo zoom"
					disabled={!zoomLimits.canZoomOut}
					onmousedown={keepFocus}
					onclick={() => map && zoomBy(map, -1, town)}
					class="size-11 cursor-pointer disabled:cursor-default disabled:opacity-35"
				>
					−
				</button>
			</div>
		{:else if !hasMapError}
			<button
				bind:this={expandButton}
				type="button"
				onclick={expand}
				class="absolute inset-0 z-10 flex cursor-pointer items-start justify-end rounded-t-[14px] p-3 -outline-offset-3 focus-visible:outline-3 focus-visible:outline-rain"
			>
				<span
					class="flex h-11 items-center gap-2 rounded-[10px] bg-raised pr-4 pl-3 font-semibold shadow-md"
				>
					<svg
						aria-hidden="true"
						viewBox="0 0 16 16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						class="size-4"
					>
						<path d="M10 2h4v4M14 2 9 7M6 14H2v-4M2 14l5-5" />
					</svg>
					Ingrandisci
				</span>
			</button>
		{/if}

		<div bind:this={mapElement} class="size-full bg-map"></div>

		{#if player.isLoadingHistory}
			<LoadingLabel class="top-3 left-3" />
		{/if}

		{#if player.missing}
			<p
				role="status"
				class="pointer-events-none absolute top-3 left-3 z-10 flex h-11 items-center gap-2 rounded-[10px] bg-raised pr-3.5 pl-3 text-[15px] leading-4 shadow-md @md:h-9"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 18 18"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					stroke-linecap="round"
					class="size-[18px] shrink-0"
				>
					<circle cx="9" cy="9" r="7.2" />
					<path d="M9 5.2v4.4M9 12.6v.1" />
				</svg>
				<span>{player.missing} <br class="@md:hidden" />non disponibile</span>
			</p>
		{/if}

		{#if areCreditsOpen}
			<!-- Close the credits with a click on the map, without enlarging it -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				onclick={() => (areCreditsOpen = false)}
				class="absolute inset-0 z-10"
			></button>
		{/if}

		<div
			class="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex flex-wrap items-end gap-1.5"
		>
			{#if legend}
				<!-- On narrow phones, shrink the legend to keep the credits in the same row -->
				<div
					class="max-w-max min-w-0 flex-1 basis-28 rounded-[5px] bg-surface/85 px-2 text-xs leading-5"
				>
					{@render legend()}
				</div>
			{/if}
			<MapCredits {sources} bind:isOpen={areCreditsOpen} />
		</div>
	</div>

	<div
		class="flex min-h-[138px] flex-wrap items-center gap-3.5 px-3.5 pt-3.5 pb-[max(12px,env(safe-area-inset-bottom))] @md:min-h-20 @md:px-4 @md:pt-4"
	>
		{#if player.images.length > 0}
			<button
				bind:this={playButton}
				type="button"
				onclick={() => player.togglePlay()}
				aria-label={player.isPlaying ? 'Pausa' : 'Riproduci'}
				class="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-on-ink"
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" class="size-6">
					<path d={player.isPlaying ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} />
				</svg>
			</button>
			<div class="w-[118px] shrink-0">
				<div class="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
					{formatHour(new Date(player.time))}
				</div>
				<div class="mt-1 text-[15px] leading-tight text-muted tabular-nums">
					{getDescription()}
				</div>
			</div>
			<div class="w-full min-w-0 @md:ml-3.5 @md:w-auto @md:flex-1">
				<MapRuler
					bind:this={ruler}
					bind:time={player.time}
					stops={player.stops}
					pendingStops={player.pendingStops}
					interval={player.interval}
					scale={player.scale}
					playbackPosition={player.playbackPosition}
					valueText={`${formatHour(new Date(player.time))}, ${getDescription()}`}
					ongrab={() => {
						player.pause();
						void player.requestHistory();
					}}
				/>
			</div>
		{:else}
			<p class="w-full text-center text-muted" role="status">
				{#if hasMapError}
					La mappa non è disponibile. Ricarica la pagina.
				{:else if player.hasError}
					Le immagini non sono disponibili. Riprova tra qualche minuto.
				{:else}
					Caricamento…
				{/if}
			</p>
		{/if}
	</div>
</dialog>

<style>
	:global(html:has(dialog:modal)) {
		overflow: hidden;
	}
</style>
