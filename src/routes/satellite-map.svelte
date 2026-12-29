<script lang="ts">
	import type { Town } from '#lib/types.ts';
	import { ImagePlayer } from '#lib/map/image-player.svelte.ts';
	import type { MapImage } from '#lib/map/layer.ts';
	import { AREAS, IMAGE_INTERVAL, loadImages } from '#lib/satellite/images.ts';
	import { NAMES_ZOOM, SatelliteLayer } from '#lib/satellite/layer.ts';
	import { getEumetsat } from '#lib/sources.ts';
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
