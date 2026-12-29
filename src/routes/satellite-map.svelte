<script lang="ts">
	import type { Town } from '$lib/api';
	import { AREAS, IMAGE_INTERVAL, loadImages } from '$lib/satellite/images';
	import { NAMES_ZOOM, SatelliteLayer } from '$lib/satellite/layer';
	import type { MapSource } from './map-credits.svelte';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const layer = new SatelliteLayer();
	const sources: MapSource[] = [
		{
			label: 'Satellite',
			links: [
				{
					name: `Dati EUMETSAT Meteosat ${new Date().getFullYear()}`,
					url: 'https://www.eumetsat.int'
				}
			]
		}
	];
</script>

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
	{sources}
/>
