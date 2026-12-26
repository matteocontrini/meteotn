<script lang="ts">
	import type { Town } from '$lib/api';
	import { AREAS, IMAGE_INTERVAL, loadImages } from '$lib/satellite/images';
	import { NAMES_ZOOM, SatelliteLayer } from '$lib/satellite/layer';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const layer = new SatelliteLayer();
	const year = new Date().getFullYear();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<MapPanel
	{town}
	title="Satellite"
	interval={IMAGE_INTERVAL}
	playInterval={250}
	{layer}
	theme="satellite"
	bounds={[-11.4, 35, 32.6, 57]}
	maxBounds={AREAS.europe.bounds}
	maxZoom={6}
	trentoMinZoom={NAMES_ZOOM}
	load={loadImages}
	hasLazyHistory
>
	{#snippet credits()}
		<a href="https://www.eumetsat.int">Dati EUMETSAT Meteosat {year}</a>
	{/snippet}
</MapPanel>
