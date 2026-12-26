<script lang="ts">
	import { pushState } from '$app/navigation';
	import type { Town } from '$lib/api';
	import { formatHour } from '$lib/forecast';
	import { getLegendGradient } from '$lib/radar/colors';
	import {
		IMAGE_INTERVAL,
		loadImages,
		removeRepeatedImages,
		type RadarImage
	} from '$lib/radar/images';
	import { RadarLayer } from '$lib/radar/layer';
	import { setMapTheme } from '$lib/radar/map-theme';
	import { Map, Marker, setWorkerUrl, type LayerSpecification } from 'maplibre-gl';
	import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { mode } from 'mode-watcher';
	import { onMount, tick, untrack } from 'svelte';
	import RadarRuler from './radar-ruler.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const MINUTE = 60 * 1000;
	/** Time that each image stays on the map during the animation */
	const PLAY_INTERVAL = 500;
	const PAUSE_AT_END = 1500;
	const TRENTINO_BOUNDS: [[number, number], [number, number]] = [
		[10.4, 45.65],
		[12, 46.55]
	];

	let dialog: HTMLDialogElement;
	let mapElement: HTMLDivElement;
	let expandButton = $state<HTMLButtonElement>();
	let ruler = $state<ReturnType<typeof RadarRuler>>();
	let map = $state.raw<Map>();
	/** Layers of the map with their original colors */
	let lightLayers = $state.raw<LayerSpecification[]>([]);
	let images = $state.raw<RadarImage[]>([]);
	let time = $state(0);
	let now = $state(Date.now());
	let isPlaying = $state(false);
	let playbackTime = $state<number | null>(null);
	let hasError = $state(false);
	// Don't use page.state, because SvelteKit clears it when the page refreshes the forecast
	let isExpanded = $state(false);

	const layer = new RadarLayer();
	let isDark = $derived(mode.current === 'dark');
	let stops = $derived(images.map((image) => image.time));
	let latest = $derived(stops[stops.length - 1] ?? 0);
	let minutesAgo = $derived(Math.max(0, Math.floor((now - time) / MINUTE)));

	$effect(() => layer.setIndex(Math.max(0, stops.indexOf(time))));
	$effect(() => layer.setDark(isDark));
	$effect(() => {
		if (map) setMapTheme(map, lightLayers, isDark);
	});

	onMount(() => {
		setWorkerUrl(mapWorkerUrl);
		let newMap: Map;
		try {
			newMap = new Map({
				container: mapElement,
				style: 'https://tiles.openfreemap.org/styles/positron',
				bounds: TRENTINO_BOUNDS,
				maxBounds: [
					[8.2, 44.6],
					[14.2, 48.3]
				],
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
			// Keep borders and place names above the rain
			newMap.addLayer(layer, 'boundary_3');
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
		let loaded: RadarImage[] = [];
		let isLoading = false;

		async function refresh() {
			if (document.hidden) return;
			now = Date.now();
			if (isLoading) return;
			isLoading = true;
			try {
				await loadImages(loaded, (next) => {
					loaded = next;
					show(removeRepeatedImages(next));
				});
				hasError = loaded.length === 0;
			} catch (error) {
				console.error(error);
				hasError = loaded.length === 0;
			} finally {
				isLoading = false;
			}
		}

		void refresh();
		const interval = setInterval(refresh, MINUTE);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(interval);
			document.removeEventListener('visibilitychange', refresh);
		};
	});

	function show(next: RadarImage[]) {
		const isAtLatest = time === latest;
		ruler?.release();
		layer.setImages(next);
		images = next;
		const isAvailable = next.some((image) => image.time === time);
		if ((isAtLatest && !isPlaying) || !isAvailable) time = next[next.length - 1].time;
	}

	$effect(() => {
		if (!isPlaying) return;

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
				current += (elapsed / PLAY_INTERVAL) * IMAGE_INTERVAL;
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

	function togglePlay() {
		ruler?.release();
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
		if (!dialog.matches(':modal')) return;
		dialog.close();
		dialog.open = true;
		void tick().then(() => {
			map?.resize();
			map?.fitBounds(TRENTINO_BOUNDS, { animate: false });
			expandButton?.focus({ preventScroll: true });
		});
	});

	// Without the button that opens it, the small map is only a picture
	$effect(() => {
		if (map) map.getCanvas().tabIndex = isExpanded ? 0 : -1;
	});

	function expand() {
		// Add a history entry, so that the back button closes the map
		pushState('', {});
		isExpanded = true;
	}

	function collapse() {
		if (isExpanded) history.back();
	}
</script>

<svelte:window onpopstate={() => (isExpanded = false)} />

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<dialog
	bind:this={dialog}
	open
	aria-label="Radar"
	oncancel={(event) => {
		event.preventDefault();
		collapse();
	}}
	onclose={collapse}
	class={[
		'flex max-h-none max-w-none flex-col overflow-hidden p-0 text-ink',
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
			<a href="https://www.meteotrentino.it">Meteotrentino</a>,
			<a href="https://openfreemap.org">OpenFreeMap</a>,
			<a href="https://www.openmaptiles.org/">OpenMapTiles</a>,
			<a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
		</p>
	</div>

	<div
		class="flex min-h-[152px] flex-wrap items-center gap-x-3.5 gap-y-3.5 px-3.5 pt-3.5 pb-[max(12px,env(safe-area-inset-bottom))] md:min-h-[92px] md:gap-x-[18px] md:px-6 md:py-4"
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
					{time === latest ? 'ultima immagine' : `${minutesAgo} min fa`}
				</div>
			</div>
			<div class="order-last w-full min-w-0 md:order-none md:w-auto md:flex-1">
				<RadarRuler
					bind:this={ruler}
					bind:time
					{stops}
					{playbackTime}
					ongrab={() => (isPlaying = false)}
				/>
			</div>
			<div class="ml-auto w-[104px] shrink-0 text-[13px] text-muted md:ml-0 md:w-[150px]">
				<div class="h-2 rounded-full" style:background={getLegendGradient(isDark)}></div>
				<div class="mt-1 flex justify-between leading-tight">
					<span>debole</span>
					<span>forte</span>
				</div>
			</div>
		{:else}
			<p class="w-full text-center text-muted" role="status">
				{hasError ? 'Il radar non è disponibile. Riprova tra qualche minuto.' : 'Carico il radar…'}
			</p>
		{/if}
	</div>
</dialog>

<style>
	:global(html:has(dialog:modal)) {
		overflow: hidden;
	}
</style>
