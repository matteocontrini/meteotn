<script lang="ts" generics="T extends MapImage">
	import { pushState } from '$app/navigation';
	import type { Town } from '$lib/api';
	import { formatHour } from '$lib/forecast';
	import type { Bounds, ImageLayer, MapImage } from '$lib/map/layer';
	import { setMapTheme, type MapTheme } from '$lib/map/theme';
	import { Map, Marker, setWorkerUrl, type LayerSpecification } from 'maplibre-gl';
	import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { onMount, tick, untrack, type Snippet } from 'svelte';
	import MapRuler from './map-ruler.svelte';

	interface Props {
		town: Town;
		title: string;
		/** Usual time between two images */
		interval: number;
		layer: ImageLayer<T>;
		theme: MapTheme;
		/** Area of the initial view */
		bounds: Bounds;
		/** Area where the user can move the map */
		maxBounds: Bounds;
		/** Load the new images, then call `onload` with all of them */
		load: (onload: (images: T[]) => void) => Promise<void>;
		/** Load the images that `load` skips until the user needs them */
		loadHistory?: (onload: (images: T[]) => void) => Promise<void>;
		credits: Snippet;
		legend: Snippet;
	}

	let {
		town,
		title,
		interval,
		layer,
		theme,
		bounds,
		maxBounds,
		load,
		loadHistory,
		credits,
		legend
	}: Props = $props();

	const MINUTE = 60 * 1000;
	/** Time that each image stays on the map during the animation */
	const PLAY_INTERVAL = 500;
	const PAUSE_AT_END = 1500;

	let dialog: HTMLDialogElement;
	let mapElement: HTMLDivElement;
	let expandButton = $state<HTMLButtonElement>();
	let ruler = $state<ReturnType<typeof MapRuler>>();
	let map = $state.raw<Map>();
	/** Layers of the map with their original colors */
	let lightLayers = $state.raw<LayerSpecification[]>([]);
	let images = $state.raw<T[]>([]);
	let time = $state(0);
	let now = $state(Date.now());
	let isPlaying = $state(false);
	let playbackTime = $state<number | null>(null);
	let hasError = $state(false);
	let isLoadingHistory = $state(false);
	// Don't use page.state, because SvelteKit clears it when the page refreshes the forecast
	let isExpanded = $state(false);
	let isCollapsing = false;

	let isHistoryRequested = false;
	let pendingUpdate: Promise<void> | null = null;

	let stops = $derived(images.map((image) => image.time));
	let latest = $derived(stops[stops.length - 1] ?? 0);
	let minutesAgo = $derived(Math.max(0, Math.floor((now - time) / MINUTE)));

	$effect(() => layer.setIndex(Math.max(0, stops.indexOf(time))));
	$effect(() => {
		if (map) setMapTheme(map, lightLayers, theme);
	});

	onMount(() => {
		setWorkerUrl(mapWorkerUrl);
		let newMap: Map;
		try {
			newMap = new Map({
				container: mapElement,
				style: 'https://tiles.openfreemap.org/styles/positron',
				bounds,
				maxBounds,
				maxZoom: 12,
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
		newMap.on('style.load', () => {
			lightLayers = newMap.getStyle().layers;
			// Keep borders and place names above the images
			layer.addTo(newMap, 'boundary_3');
			for (const { id } of newMap.getStyle().layers) {
				if (!/^(label|water_name)_/.test(id)) continue;
				newMap.setLayoutProperty(id, 'text-field', [
					'coalesce',
					['get', 'name:it'],
					['get', 'name']
				]);
			}
		});
		map = newMap;
		return () => newMap.remove();
	});

	$effect(() => {
		if (!map) return;
		const element = document.createElement('div');
		element.className = 'size-3 rounded-full border-2 border-on-ink bg-ink shadow';
		const marker = new Marker({ element })
			.setLngLat([Number(town.longitude), Number(town.latitude)])
			.addTo(map);
		return () => marker.remove();
	});

	onMount(() => {
		function refresh() {
			if (document.hidden) return;
			now = Date.now();
			if (!pendingUpdate) void update(load);
		}

		refresh();
		const interval = setInterval(refresh, MINUTE);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(interval);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	function update(loadImages: typeof load): Promise<void> {
		pendingUpdate = loadImages(show)
			.catch((error) => console.error(error))
			.finally(() => {
				hasError = images.length === 0;
				pendingUpdate = null;
			});
		return pendingUpdate;
	}

	async function requestHistory() {
		if (!loadHistory || isHistoryRequested) return;
		isHistoryRequested = true;
		isLoadingHistory = true;
		await pendingUpdate;
		await update(loadHistory);
		isLoadingHistory = false;
	}

	function show(next: T[]) {
		const isAtLatest = time === latest;
		const isSameRange = next[0].time === stops[0] && next[next.length - 1].time === latest;
		// Don't interrupt the user when the ruler doesn't change
		if (!isSameRange) ruler?.release();
		layer.setImages(next);
		images = next;
		const isAvailable = next.some((image) => image.time === time);
		if ((isAtLatest && !isPlaying) || !isAvailable) time = next[next.length - 1].time;
	}

	$effect(() => {
		if (!isPlaying || isLoadingHistory) return;

		let current = untrack(() => time);
		let previous = performance.now();
		let waited = 0;
		let request = requestAnimationFrame(function step(timestamp) {
			const elapsed = timestamp - previous;
			previous = timestamp;
			if (current >= latest) {
				waited += elapsed;
				if (waited > PAUSE_AT_END) {
					current = stops[0];
					waited = 0;
				}
			} else {
				current += (elapsed / PLAY_INTERVAL) * interval;
			}
			current = Math.max(stops[0], Math.min(latest, current));
			playbackTime = current;
			time = stops.findLast((stop) => stop <= current) ?? stops[0];
			request = requestAnimationFrame(step);
		});
		return () => {
			cancelAnimationFrame(request);
			playbackTime = null;
		};
	});

	function formatAge(minutes: number): string {
		if (minutes < 60) return `${minutes} min fa`;
		return `${Math.floor(minutes / 60)} h ${minutes % 60} min fa`;
	}

	function togglePlay() {
		ruler?.release();
		void requestHistory();
		if (!isPlaying && time === latest) time = stops[0];
		isPlaying = !isPlaying;
	}

	// The same element is a part of the page or a modal dialog, so that the map isn't created twice
	$effect(() => {
		if (isExpanded) {
			dialog.open = false;
			dialog.showModal();
			map?.resize();
			return;
		}
		// The browser can close the modal dialog by itself, for example with the Esc key
		if (dialog.open && !dialog.matches(':modal')) return;
		dialog.close();
		dialog.open = true;
		void tick().then(() => {
			map?.resize();
			map?.fitBounds(bounds, { animate: false });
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
	}
</script>

<svelte:window onpopstate={handlePopState} />

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<dialog
	bind:this={dialog}
	open
	aria-label={title}
	oncancel={(event) => {
		event.preventDefault();
		collapse();
	}}
	onclose={collapse}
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
				class="absolute top-3.5 left-3.5 z-10 flex h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-raised pr-4 pl-3 font-semibold shadow-md"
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
				class="absolute top-3.5 right-3.5 z-10 flex flex-col divide-y divide-hairline overflow-hidden rounded-[10px] bg-raised text-[22px] shadow-md"
			>
				<button
					type="button"
					aria-label="Aumenta lo zoom"
					onclick={() => map?.zoomIn()}
					class="size-11 cursor-pointer">+</button
				>
				<button
					type="button"
					aria-label="Riduci lo zoom"
					onclick={() => map?.zoomOut()}
					class="size-11 cursor-pointer">−</button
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

		<p
			class="absolute right-0 bottom-0 z-10 rounded-tl-md bg-surface/85 px-1.5 text-xs leading-5 text-muted"
		>
			{@render credits()},
			<a href="https://openfreemap.org">OpenFreeMap</a>,
			<a href="https://www.openmaptiles.org/">OpenMapTiles</a>,
			<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
		</p>
	</div>

	<div
		class="flex min-h-[152px] flex-wrap items-center gap-x-3.5 gap-y-3.5 px-3.5 pt-3.5 pb-[max(12px,env(safe-area-inset-bottom))] @2xl:min-h-[92px] @2xl:gap-x-[18px] @2xl:px-6 @2xl:py-4"
	>
		{#if images.length > 0}
			<button
				type="button"
				onclick={togglePlay}
				aria-label={isPlaying ? 'Pausa' : 'Riproduci'}
				class="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-on-ink"
			>
				<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" class="size-6">
					<path d={isPlaying ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5v14l11-7z'} />
				</svg>
			</button>
			<div class="w-32 shrink-0">
				<div class="text-[28px] leading-none font-semibold tracking-tight tabular-nums">
					{formatHour(new Date(time))}
				</div>
				<div class="mt-1 text-[15px] leading-tight text-muted tabular-nums">
					{time === latest ? 'ultima immagine' : formatAge(minutesAgo)}
				</div>
			</div>
			<div class="order-last w-full min-w-0 @2xl:order-none @2xl:w-auto @2xl:flex-1">
				<MapRuler
					bind:this={ruler}
					bind:time
					{stops}
					{interval}
					{playbackTime}
					ongrab={() => {
						isPlaying = false;
						void requestHistory();
					}}
				/>
			</div>
			<div class="ml-auto shrink-0 text-[13px] text-muted @2xl:ml-0">
				{@render legend()}
			</div>
		{:else}
			<p class="w-full text-center text-muted" role="status">
				{hasError
					? 'Le immagini non sono disponibili. Riprova tra qualche minuto.'
					: 'Carico le immagini…'}
			</p>
		{/if}
	</div>
</dialog>

<style>
	:global(html:has(dialog:modal)) {
		overflow: hidden;
	}
</style>
