import type { ImageLayer, MapImage } from '#lib/map/layer.ts';
import { SATELLITE_BORDER } from '#lib/map/theme.ts';
import type { FilterSpecification, Map } from 'maplibre-gl';
import { AREAS, getImageUrl, preloadImage, type Area } from './images';

/** Zoom level where the images of the Alps appear */
const DETAIL_ZOOM = 4.4;
/** Zoom level where the names of the cities appear */
export const NAMES_ZOOM = 5;
const DETAIL_ANCHOR = 'satellite-detail';
const COASTLINES_OUTLINE = 'coastlines-outline';

/** Map layers with one image each. Only one is visible. */
class ImageStack {
	private times = new Set<number>();
	private shownTime?: number;

	constructor(
		private map: Map,
		private area: Area,
		private beforeId: string,
		onready: () => void
	) {
		map.on('sourcedata', ({ sourceId }) => {
			if (sourceId.startsWith(`${area}-`)) onready();
		});
	}

	private getId(time: number): string {
		return `${this.area}-${time}`;
	}

	add(time: number) {
		if (this.times.has(time)) return;
		const id = this.getId(time);
		const [left, bottom, right, top] = AREAS[this.area].bounds;
		this.map.addSource(id, {
			type: 'image',
			url: getImageUrl(this.area, time),
			coordinates: [
				[left, top],
				[right, top],
				[right, bottom],
				[left, bottom]
			]
		});
		this.map.addLayer(
			{
				id,
				type: 'raster',
				source: id,
				paint: {
					'raster-opacity': 0,
					// Change image without a fade, otherwise the background shows through
					'raster-opacity-transition': { duration: 0 },
					'raster-fade-duration': 0
				}
			},
			this.beforeId
		);
		this.times.add(time);
	}

	isReady(time: number): boolean {
		return this.times.has(time) && this.map.isSourceLoaded(this.getId(time));
	}

	show(time: number | undefined) {
		if (time === this.shownTime) return;
		if (time !== undefined) this.map.setPaintProperty(this.getId(time), 'raster-opacity', 1);
		if (this.shownTime !== undefined) {
			this.map.setPaintProperty(this.getId(this.shownTime), 'raster-opacity', 0);
		}
		this.shownTime = time;
	}

	removeOthers(times: Set<number>) {
		for (const time of this.times) {
			if (times.has(time) || time === this.shownTime) continue;
			this.map.removeLayer(this.getId(time));
			this.map.removeSource(this.getId(time));
			this.times.delete(time);
		}
	}
}

/** Images of Europe, with the detailed images of the Alps above them at high zoom */
export class SatelliteLayer implements ImageLayer<MapImage> {
	private map?: Map;
	private europe?: ImageStack;
	private alps?: ImageStack;
	private images: MapImage[] = [];
	private index = 0;
	private requestedDetails = new Set<number>();

	addTo(map: Map, beforeId: string) {
		this.map = map;
		this.hideLayers(map, beforeId);
		map.addLayer(
			{ id: DETAIL_ANCHOR, type: 'background', layout: { visibility: 'none' } },
			beforeId
		);
		this.addCoastlines(map, beforeId);
		const show = () => this.show();
		this.europe = new ImageStack(map, 'europe', DETAIL_ANCHOR, show);
		this.alps = new ImageStack(map, 'alps', COASTLINES_OUTLINE, show);
		map.on('zoomend', () => {
			this.loadDetails();
			this.show();
		});
		map.on('remove', () => {
			this.map = this.europe = this.alps = undefined;
			this.requestedDetails.clear();
		});
		this.addImages();
	}

	setImages(images: MapImage[]) {
		this.images = images;
		this.addImages();
	}

	setIndex(index: number) {
		this.index = index;
		this.show();
	}

	/** Hide the layers below the images and the country names. Show the other names from `NAMES_ZOOM`. */
	private hideLayers(map: Map, beforeId: string) {
		let isAbove = false;
		for (const { id, type, minzoom = 0, maxzoom = 24 } of map.getStyle().layers) {
			isAbove ||= id === beforeId;
			if (isAbove ? /^label_country/.test(id) : type !== 'background') {
				map.setLayoutProperty(id, 'visibility', 'none');
			} else if (type === 'symbol') {
				map.setLayerZoomRange(id, Math.max(minzoom, NAMES_ZOOM), maxzoom);
			}
		}
	}

	/** Draw the coastlines, and a dark outline below them and below the country borders */
	private addCoastlines(map: Map, beforeId: string) {
		const isOcean: FilterSpecification = ['==', ['get', 'class'], 'ocean'];
		const isCountry = map.getFilter('boundary_2') as FilterSpecification;
		const outline = { color: 'rgb(11 24 32 / 0.45)', width: 3 };
		const lines = [
			{ id: COASTLINES_OUTLINE, layer: 'water', filter: isOcean, ...outline },
			{ id: 'borders-outline', layer: 'boundary', filter: isCountry, ...outline },
			{ id: 'coastlines', layer: 'water', filter: isOcean, color: SATELLITE_BORDER, width: 1.1 }
		];
		for (const { id, layer, filter, color, width } of lines) {
			map.addLayer(
				{
					id,
					type: 'line',
					source: 'openmaptiles',
					'source-layer': layer,
					filter,
					layout: { 'line-join': 'round' },
					paint: { 'line-color': color, 'line-width': width }
				},
				beforeId
			);
		}
	}

	private addImages() {
		if (!this.europe) return;
		for (const { time, isLoaded } of this.images) if (isLoaded) this.europe.add(time);
		this.loadDetails();
		this.show();

		const times = new Set(this.images.map(({ time }) => time));
		this.europe.removeOthers(times);
		this.alps?.removeOthers(times);
	}

	private isDetailed(): boolean {
		return (this.map?.getZoom() ?? 0) >= DETAIL_ZOOM;
	}

	/** Load the images of the Alps, starting from the visible one */
	private loadDetails() {
		if (!this.isDetailed()) return;
		const current = this.images[this.index]?.time;
		const times = this.images.filter(({ isLoaded }) => isLoaded).map(({ time }) => time);
		times.sort((a, b) => Math.abs(a - current) - Math.abs(b - current));
		for (const time of times) {
			if (this.requestedDetails.has(time)) continue;
			this.requestedDetails.add(time);
			preloadImage('alps', time)
				.then((isAvailable) => {
					if (isAvailable && this.images.some((image) => image.time === time)) this.alps?.add(time);
				})
				.catch((error) => {
					console.error(error);
					this.requestedDetails.delete(time);
				});
		}
	}

	private show() {
		const { europe, alps } = this;
		const time = this.images[this.index]?.time;
		if (!europe || !alps || time === undefined) return;

		// While the image loads, show the nearest one that is ready
		const ready = this.images.map((image) => image.time).filter((other) => europe.isReady(other));
		if (ready.length > 0) {
			const nearest = ready.reduce((best, other) =>
				Math.abs(other - time) < Math.abs(best - time) ? other : best
			);
			europe.show(nearest);
			alps.show(this.isDetailed() && alps.isReady(nearest) ? nearest : undefined);
		}
	}
}
