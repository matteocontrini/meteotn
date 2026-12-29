<script lang="ts">
	import type { Town } from '#lib/types.ts';
	import { ImagePlayer } from '#lib/map/image-player.svelte.ts';
	import { getLegendGradient } from '#lib/radar/colors.ts';
	import { loadRadarAndForecast, selectImages } from '#lib/radar/forecast.ts';
	import { IMAGE_INTERVAL, type RadarImage } from '#lib/radar/images.ts';
	import { RadarLayer } from '#lib/radar/layer.ts';
	import { METEO_SWISS, METEO_TRENTINO_RADAR } from '#lib/sources.ts';
	import { mode } from 'mode-watcher';
	import type { MapSource } from './map-credits.svelte';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const sources: MapSource[] = [
		{ label: 'Radar', links: [METEO_TRENTINO_RADAR] },
		{ label: 'Previsione', links: [METEO_SWISS] }
	];

	const layer = new RadarLayer();
	const player = new ImagePlayer<RadarImage>({
		layer,
		interval: IMAGE_INTERVAL,
		playInterval: 500,
		load: loadRadarAndForecast,
		filter: selectImages,
		getMissing
	});
	let isDark = $derived(mode.current === 'dark');

	$effect(() => layer.setDark(isDark));

	function getMissing(images: RadarImage[]): string | null {
		if (!images.some(({ isForecast }) => isForecast)) return 'Previsione';
		return images.every(({ isForecast }) => isForecast) ? 'Radar' : null;
	}
</script>

<MapPanel
	{town}
	title="Radar e previsione"
	{player}
	theme={isDark ? 'dark' : 'light'}
	bounds={[10.35, 45.55, 12.05, 46.72]}
	maxBounds={[8.2, 44.6, 14.2, 48.3]}
	maxZoom={12}
	{sources}
>
	{#snippet legend()}
		<div class="flex items-center gap-1.5">
			<span>debole</span>
			<span class="h-2 w-14 min-w-4 rounded-full" style:background={getLegendGradient(isDark)}
			></span>
			<span>forte</span>
		</div>
	{/snippet}
</MapPanel>
