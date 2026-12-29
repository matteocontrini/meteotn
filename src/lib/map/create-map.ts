import type { Town } from '$lib/api';
import {
	Map,
	MercatorCoordinate,
	setWorkerUrl,
	type LayerSpecification,
	type PaddingOptions
} from 'maplibre-gl';
import mapWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Bounds, ImageLayer, MapImage } from './layer';
import { addBorder, addPlaces } from './places';

interface Options {
	container: HTMLElement;
	layer: Pick<ImageLayer<MapImage>, 'addTo'>;
	/** Area of the initial view */
	bounds: Bounds;
	padding: PaddingOptions;
	/** Area where the user can move the map */
	maxBounds: Bounds;
	maxZoom: number;
	/** Zoom level where the name of Trento appears */
	trentoMinZoom: number;
	/** Called when the map is ready, with the layers in their original colors */
	onload: (lightLayers: LayerSpecification[]) => void;
}

/** Create a map with the images below the borders and the place names */
export function createMap({
	container,
	layer,
	bounds,
	padding,
	maxBounds,
	maxZoom,
	trentoMinZoom,
	onload
}: Options): Map {
	setWorkerUrl(mapWorkerUrl);
	const map = new Map({
		container,
		style: 'https://tiles.openfreemap.org/styles/positron',
		bounds,
		fitBoundsOptions: { padding },
		maxBounds,
		maxZoom,
		dragRotate: false,
		pitchWithRotate: false,
		touchPitch: false,
		attributionControl: false
	});
	map.touchZoomRotate.disableRotation();
	map.keyboard.disableRotation();
	map.on('style.load', () => {
		const { layers } = map.getStyle();
		// Keep borders and place names above the images
		layer.addTo(map, 'boundary_3');
		map.setLayoutProperty('label_state', 'visibility', 'none');
		for (const { id } of layers) {
			if (!/^(label|water_name)_/.test(id)) continue;
			map.setLayoutProperty(id, 'text-field', ['coalesce', ['get', 'name:it'], ['get', 'name']]);
		}
		addBorder(map, 'waterway_line_label');
		addPlaces(map, trentoMinZoom);
		onload(layers);
	});
	return map;
}

export function getZoomLimits(map: Map, maxBounds: Bounds, maxZoom: number) {
	const [left, bottom, right, top] = maxBounds;
	const start = MercatorCoordinate.fromLngLat([left, top]);
	const end = MercatorCoordinate.fromLngLat([right, bottom]);
	// The map can't get smaller than `maxBounds`
	const { clientWidth, clientHeight } = map.getContainer();
	const size = Math.max(clientWidth / (end.x - start.x), clientHeight / (end.y - start.y));
	const minZoom = Math.log2(size / 512);
	return {
		canZoomIn: map.getZoom() < maxZoom - 0.01,
		canZoomOut: map.getZoom() > minZoom + 0.01
	};
}

/** Zoom around the town when it is visible, otherwise around the center of the map */
export function zoomBy(map: Map, levels: number, town: Town) {
	const position: [number, number] = [Number(town.longitude), Number(town.latitude)];
	const around = map.getBounds().contains(position) ? position : map.getCenter();
	map.zoomTo(map.getZoom() + levels, { around });
}
