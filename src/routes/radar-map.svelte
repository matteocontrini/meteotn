<script lang="ts">
	import type { Town } from '$lib/api';
	import { getLegendGradient } from '$lib/radar/colors';
	import { loadRadarAndForecast, selectImages } from '$lib/radar/forecast';
	import { IMAGE_INTERVAL, type RadarImage } from '$lib/radar/images';
	import { RadarLayer } from '$lib/radar/layer';
	import { mode } from 'mode-watcher';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const layer = new RadarLayer();
	let isDark = $derived(mode.current === 'dark');

	$effect(() => layer.setDark(isDark));

	function getMissing(images: RadarImage[]): string | null {
		if (!images.some(({ isForecast }) => isForecast)) return 'Previsione';
		return images.every(({ isForecast }) => isForecast) ? 'Radar' : null;
	}
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<MapPanel
	{town}
	title="Radar e previsione"
	interval={IMAGE_INTERVAL}
	playInterval={500}
	{layer}
	theme={isDark ? 'dark' : 'light'}
	bounds={[10.35, 45.55, 12.05, 46.72]}
	maxBounds={[8.2, 44.6, 14.2, 48.3]}
	maxZoom={12}
	load={loadRadarAndForecast}
	filter={selectImages}
	{getMissing}
>
	{#snippet credits()}
		<a href="https://www.meteotrentino.it">Meteo Trentino</a>,
		<a
			href="https://www.meteosvizzera.admin.ch/tempo/sistemi-di-allerta-e-previsione/sistema-di-previsione-numerica-icon.html"
			>MeteoSvizzera</a
		>
	{/snippet}
	{#snippet legend()}
		<div class="flex items-center gap-[7px]">
			<span>debole</span>
			<span class="h-2 w-14 rounded-full" style:background={getLegendGradient(isDark)}></span>
			<span>forte</span>
		</div>
	{/snippet}
</MapPanel>
