<script lang="ts">
	import type { Town } from '$lib/api';
	import { getLegendGradient } from '$lib/radar/colors';
	import { loadRadarAndForecast, selectImages } from '$lib/radar/forecast';
	import { IMAGE_INTERVAL, type RadarImage } from '$lib/radar/images';
	import { RadarLayer } from '$lib/radar/layer';
	import { mode } from 'mode-watcher';
	import type { MapSource } from './map-credits.svelte';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const sources: MapSource[] = [
		{
			label: 'Radar',
			links: [{ name: 'Meteo Trentino', url: 'https://www.meteotrentino.it' }]
		},
		{
			label: 'Previsione',
			links: [
				{
					name: 'MeteoSvizzera',
					url: 'https://www.meteosvizzera.admin.ch/tempo/sistemi-di-allerta-e-previsione/sistema-di-previsione-numerica-icon.html'
				}
			]
		}
	];

	const layer = new RadarLayer();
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
