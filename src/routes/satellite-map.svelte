<script lang="ts">
	import type { Town } from '$lib/types';
	import { ImagePlayer } from '$lib/map/image-player.svelte';
	import type { MapImage } from '$lib/map/layer';
	import { AREAS, IMAGE_INTERVAL, loadImages } from '$lib/satellite/images';
	import { NAMES_ZOOM, SatelliteLayer } from '$lib/satellite/layer';
	import { getEumetsat } from '$lib/sources';
	import type { MapSource } from './map-credits.svelte';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const player = new ImagePlayer<MapImage>({
		layer: new SatelliteLayer(),
		interval: IMAGE_INTERVAL,
		playInterval: 250,
		load: loadImages,
		hasLazyHistory: true
	});
	const sources: MapSource[] = [{ label: 'Satellite', links: [getEumetsat()] }];
</script>

<MapPanel
	{town}
	title="Satellite"
	{player}
	theme="satellite"
	bounds={[-11.4, 35, 32.6, 57]}
	maxBounds={AREAS.europe.bounds}
	maxZoom={6}
	trentoMinZoom={NAMES_ZOOM}
	{sources}
/>
