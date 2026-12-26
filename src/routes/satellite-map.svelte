<script lang="ts">
	import type { Town } from '$lib/api';
	import {
		IMAGE_BOUNDS,
		IMAGE_INTERVAL,
		loadImages,
		type SatelliteImage
	} from '$lib/satellite/images';
	import { SatelliteLayer } from '$lib/satellite/layer';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const layer = new SatelliteLayer();
	const year = new Date().getFullYear();
	let loaded: SatelliteImage[] = [];
	let mustLoadAll = false;

	function load(onload: (images: SatelliteImage[]) => void): Promise<void> {
		return loadImages(loaded, mustLoadAll, (next) => {
			loaded = next;
			onload(next);
		});
	}

	function loadHistory(onload: (images: SatelliteImage[]) => void): Promise<void> {
		mustLoadAll = true;
		return load(onload);
	}
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<MapPanel
	{town}
	title="Satellite"
	interval={IMAGE_INTERVAL}
	{layer}
	theme="satellite"
	bounds={[6.5, 43.7, 14, 47.2]}
	maxBounds={IMAGE_BOUNDS}
	{load}
	{loadHistory}
>
	{#snippet credits()}
		<a href="https://www.eumetsat.int">Dati EUMETSAT Meteosat {year}</a>
	{/snippet}
	{#snippet legend()}
		<p class="w-[104px] leading-tight @2xl:w-[150px]">Di notte le nubi basse sono in blu</p>
	{/snippet}
</MapPanel>
