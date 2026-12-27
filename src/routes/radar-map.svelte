<script lang="ts">
	import type { Town } from '$lib/api';
	import { getLegendGradient } from '$lib/radar/colors';
	import { IMAGE_INTERVAL, loadImages, removeRepeatedImages } from '$lib/radar/images';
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
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<MapPanel
	{town}
	title="Radar"
	interval={IMAGE_INTERVAL}
	playInterval={500}
	{layer}
	theme={isDark ? 'dark' : 'light'}
	bounds={[10.35, 45.55, 12.05, 46.72]}
	maxBounds={[8.2, 44.6, 14.2, 48.3]}
	maxZoom={12}
	load={loadImages}
	filter={removeRepeatedImages}
>
	{#snippet credits()}
		<a href="https://www.meteotrentino.it">Meteo Trentino</a>
	{/snippet}
	{#snippet legend()}
		<div class="flex items-center gap-[7px]">
			<span>debole</span>
			<span class="h-2 w-14 rounded-full" style:background={getLegendGradient(isDark)}></span>
			<span>forte</span>
		</div>
	{/snippet}
</MapPanel>
