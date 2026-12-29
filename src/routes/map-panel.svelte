<script lang="ts" generics="T extends MapImage">
	import { pushState } from '$app/navigation';
	import type { Town } from '$lib/api';
	import { getDateKey, formatHour } from '$lib/forecast';
	import type { Bounds, ImageLayer, MapImage } from '$lib/map/layer';
	import {
		addBorder,
		addPlaces,
		setPlaces,
		setPlacesTheme,
		setPlacesVisible
	} from '$lib/map/places';
	import { createRulerScale } from '$lib/map/ruler-scale';
	import { setMapTheme, type MapTheme } from '$lib/map/theme';
	import { Map, MercatorCoordinate, setWorkerUrl, type LayerSpecification } from 'maplibre-gl';
	import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import LoadingLabel from './loading-label.svelte';
	import MapCredits, { type MapSource } from './map-credits.svelte';
	import MapRuler from './map-ruler.svelte';

	interface Props {
		town: Town;
		title: string;
		/** Usual time between two images */
		interval: number;
		/** Time that each image stays on the map during the animation */
		playInterval: number;
		layer: ImageLayer<T>;
		theme: MapTheme;
		/** Area of the initial view */
		bounds: Bounds;
		/** Area where the user can move the map */
		maxBounds: Bounds;
		maxZoom: number;
		/** Zoom level where the name of Trento appears */
		trentoMinZoom?: number;
		/**
		 * Load the images that are not in `current`, then call `onload` with all of them.
		 * Load only the latest image until `mustLoadAll` is true, if `hasLazyHistory` is set.
		 */
		load: (current: T[], onload: (images: T[]) => void, mustLoadAll: boolean) => Promise<void>;
		hasLazyHistory?: boolean;
		/** Select the images to show */
		filter?: (images: T[]) => T[];
		/** Get the name of the data that is not in the images, for example when a source fails */
		getMissing?: (images: T[]) => string | null;
		/** Sources of the images */
		sources: MapSource[];
		legend?: Snippet;
	}

	let {
		town,
		title,
		interval,
		playInterval,
		layer,
		theme,
		bounds,
		maxBounds,
		maxZoom,
		trentoMinZoom = 0,
		load,
		hasLazyHistory = false,
		filter = (images) => images,
		getMissing = () => null,
		sources,
		legend
	}: Props = $props();

	const MINUTE = 60 * 1000;
	const DAY = 24 * 60 * MINUTE;
	const PAUSE_AT_END = 1500;

	let dialog: HTMLDialogElement;
	let mapElement: HTMLDivElement;
	let expandButton = $state<HTMLButtonElement>();
	let playButton = $state<HTMLButtonElement>();
	let ruler = $state<ReturnType<typeof MapRuler>>();
	let map = $state.raw<Map>();
	/** Layers of the map with their original colors */
	let lightLayers = $state.raw<LayerSpecification[]>([]);
	let images = $state.raw<T[]>([]);
	let time = $state(0);
	let now = $state(Date.now());
	let isPlaying = $state(false);
	let playbackPosition = $state<number | null>(null);
	let hasError = $state(false);
	/** Whether the first update has finished */
	let hasUpdated = $state(false);
	let isLoadingHistory = $state(false);
	// Don't use page.state, because SvelteKit clears it when the page refreshes the forecast
	let isExpanded = $state(false);
	let isCollapsing = false;
	let areCreditsOpen = $state(false);
	let canZoomIn = $state(true);
	let canZoomOut = $state(true);

	/** All the images, also the ones that `filter` removes */
	let loaded: T[] = [];
	let mustLoadAll = false;
	let pendingUpdate: Promise<void> | null = null;

	let stops = $derived(images.map((image) => image.time));
	let pendingStops = $derived(
		isLoadingHistory ? images.filter(({ isLoaded }) => !isLoaded).map((image) => image.time) : []
	);
	let scale = $derived(createRulerScale(images, interval));
	let latest = $derived(getLatest(images));
	let end = $derived(stops[stops.length - 1] ?? 0);
	let isForecast = $derived(images.some((image) => image.time === time && image.isForecast));
	let missing = $derived(hasUpdated && images.length > 0 ? getMissing(images) : null);
	let minutesAgo = $derived(Math.max(0, Math.floor((now - time) / MINUTE)));

	$effect(() => layer.setIndex(Math.max(0, stops.indexOf(time))));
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
		setWorkerUrl(mapWorkerUrl);
		let newMap: Map;
		try {
			newMap = new Map({
				container: mapElement,
				style: 'https://tiles.openfreemap.org/styles/positron',
				bounds,
				fitBoundsOptions: getFitOptions(),
				maxBounds,
				maxZoom,
				dragRotate: false,
				pitchWithRotate: false,
				touchPitch: false,
				attributionControl: false
			});
		} catch (error) {
			console.error(error);
			hasError = true;
			return;
		}
		newMap.touchZoomRotate.disableRotation();
		newMap.keyboard.disableRotation();
		newMap.getCanvas().addEventListener('mousedown', keepFocus);
		newMap.on('style.load', () => {
			const { layers } = newMap.getStyle();
			// Keep borders and place names above the images
			layer.addTo(newMap, 'boundary_3');
			newMap.setLayoutProperty('label_state', 'visibility', 'none');
			for (const { id } of layers) {
				if (!/^(label|water_name)_/.test(id)) continue;
				newMap.setLayoutProperty(id, 'text-field', [
					'coalesce',
					['get', 'name:it'],
					['get', 'name']
				]);
			}
			addBorder(newMap, 'waterway_line_label');
			addPlaces(newMap, trentoMinZoom);
			lightLayers = layers;
		});
		newMap.on('zoom', updateZoomLimits);
		newMap.on('resize', updateZoomLimits);
		map = newMap;
		return () => newMap.remove();
	});

	/** On small maps, leave space for the button at the top and the legend at the bottom */
	function getFitOptions() {
		const space = legend && mapElement.clientWidth < 560 ? 28 : 0;
		return { padding: { top: space, right: 0, bottom: space, left: 0 } };
	}

	function updateZoomLimits() {
		if (!map) return;
		const [left, bottom, right, top] = maxBounds;
		const start = MercatorCoordinate.fromLngLat([left, top]);
		const end = MercatorCoordinate.fromLngLat([right, bottom]);
		// The map can't get smaller than `maxBounds`
		const { clientWidth, clientHeight } = map.getContainer();
		const size = Math.max(clientWidth / (end.x - start.x), clientHeight / (end.y - start.y));
		const minZoom = Math.log2(size / 512);
		canZoomIn = map.getZoom() < maxZoom - 0.01;
		canZoomOut = map.getZoom() > minZoom + 0.01;
	}

	onMount(() => {
		function refresh() {
			if (document.hidden) return;
			now = Date.now();
			if (!pendingUpdate) void update();
		}

		refresh();
		const interval = setInterval(refresh, MINUTE);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(interval);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	function update(): Promise<void> {
		const onload = (next: T[]) => {
			loaded = next;
			show(filter(next));
		};
		pendingUpdate = load(loaded, onload, mustLoadAll)
			.catch((error) => console.error(error))
			.finally(() => {
				hasError = images.length === 0;
				hasUpdated = true;
				pendingUpdate = null;
			});
		return pendingUpdate;
	}

	async function requestHistory() {
		if (!hasLazyHistory || mustLoadAll) return;
		mustLoadAll = true;
		isLoadingHistory = true;
		await pendingUpdate;
		await update();
		isLoadingHistory = false;
	}

	function show(next: T[]) {
		const isAtLatest = time === latest;
		const nextLatest = getLatest(next);
		const isSameRange =
			next[0].time === stops[0] && nextLatest === latest && next[next.length - 1].time === end;
		// Don't interrupt the user when the ruler doesn't change
		if (!isSameRange) ruler?.release();
		layer.setImages(next);
		images = next;
		const isAvailable = next.some((image) => image.time === time);
		if ((isAtLatest && !isPlaying) || !isAvailable) time = nextLatest;
	}

	/** Get the time of the last image before the forecast, or the first forecast when there are none */
	function getLatest(images: T[]): number {
		return (images.findLast(({ isForecast }) => !isForecast) ?? images[0])?.time ?? 0;
	}

	$effect(() => {
		if (!isPlaying || isLoadingHistory) return;

		// Start again when new images change the positions
		const { length, toPosition } = scale;
		let current = toPosition(untrack(() => time));
		let previous = performance.now();
		let waited = 0;
		let request = requestAnimationFrame(function step(timestamp) {
			const elapsed = timestamp - previous;
			previous = timestamp;
			if (current >= length) {
				waited += elapsed;
				if (waited > PAUSE_AT_END) {
					current = 0;
					waited = 0;
				}
			} else {
				current += elapsed / playInterval;
			}
			current = Math.min(length, current);
			playbackPosition = current;
			time = stops.findLast((stop) => toPosition(stop) <= current) ?? stops[0];
			request = requestAnimationFrame(step);
		});
		return () => {
			cancelAnimationFrame(request);
			playbackPosition = null;
		};
	});

	/** Zoom around the town when it is visible, otherwise around the center of the map */
	function zoomBy(levels: number) {
		if (!map) return;
		const position: [number, number] = [Number(town.longitude), Number(town.latitude)];
		const around = map.getBounds().contains(position) ? position : map.getCenter();
		map.zoomTo(map.getZoom() + levels, { around });
	}

	function formatAge(minutes: number): string {
		if (minutes < 60) return `${minutes} min fa`;
		const rest = minutes % 60 === 0 ? '' : ` ${minutes % 60} min`;
		return `${Math.floor(minutes / 60)} h${rest} fa`;
	}

	function getDescription(): string {
		if (!isForecast) return time === latest ? 'ultima immagine' : formatAge(minutesAgo);
		const day = getDateKey(new Date(time));
		if (day === getDateKey(new Date(now))) return 'previsione';
		return day === getDateKey(new Date(now + DAY)) ? 'domani' : 'dopodomani';
	}

	function togglePlay() {
		// Don't stop the ruler during a pause, because it can still be moving to the first image
		if (!isPlaying) ruler?.release();
		void requestHistory();
		if (!isPlaying && (time === latest || time === end)) time = stops[0];
		isPlaying = !isPlaying;
	}

	/** Play or pause with the space key, and change image with the arrow keys */
	function handleKeydown(event: KeyboardEvent) {
		const hasModifier = event.altKey || event.ctrlKey || event.metaKey;
		if (event.defaultPrevented || hasModifier || images.length === 0) return;
		const target = event.target as Element;

		if (event.key === ' ' && !target.closest('button, a')) {
			event.preventDefault();
			if (!event.repeat) togglePlay();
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
			map?.fitBounds(bounds, { ...getFitOptions(), animate: false });
			expandButton?.focus({ preventScroll: true });
		});
	});

	// Without the button that opens it, the small map is only a picture
	$effect(() => {
		if (map) map.getCanvas().tabIndex = isExpanded ? 0 : -1;
	});

	function expand() {
		void requestHistory();
		// Add a history entry, so that the back button closes the map
		pushState('', {});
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
					disabled={!canZoomIn}
					onmousedown={keepFocus}
					onclick={() => zoomBy(1)}
					class="size-11 cursor-pointer disabled:cursor-default disabled:opacity-35">+</button
				>
				<button
					type="button"
					aria-label="Riduci lo zoom"
					disabled={!canZoomOut}
					onmousedown={keepFocus}
					onclick={() => zoomBy(-1)}
					class="size-11 cursor-pointer disabled:cursor-default disabled:opacity-35">−</button
				>
			</div>
		{:else}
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

		{#if isLoadingHistory}
			<LoadingLabel class="top-3 left-3" />
		{/if}

		{#if missing}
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
				<span>{missing} <br class="@md:hidden" />non disponibile</span>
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
		{#if images.length > 0}
			<button
				bind:this={playButton}
				type="button"
				onclick={togglePlay}
				aria-label={isPlaying ? 'Pausa' : 'Riproduci'}
				class="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-on-ink"
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" class="size-6">
					<path d={isPlaying ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} />
				</svg>
			</button>
			<div class="w-[118px] shrink-0">
				<div class="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
					{formatHour(new Date(time))}
				</div>
				<div class="mt-1 text-[15px] leading-tight text-muted tabular-nums">
					{getDescription()}
				</div>
			</div>
			<div class="w-full min-w-0 @md:ml-3.5 @md:w-auto @md:flex-1">
				<MapRuler
					bind:this={ruler}
					bind:time
					{stops}
					{pendingStops}
					{interval}
					{scale}
					{playbackPosition}
					valueText={`${formatHour(new Date(time))}, ${getDescription()}`}
					ongrab={() => {
						isPlaying = false;
						void requestHistory();
					}}
				/>
			</div>
		{:else}
			<p class="w-full text-center text-muted" role="status">
				{hasError
					? 'Le immagini non sono disponibili. Riprova tra qualche minuto.'
					: 'Caricamento…'}
			</p>
		{/if}
	</div>
</dialog>

<style>
	:global(html:has(dialog:modal)) {
		overflow: hidden;
	}
</style>
