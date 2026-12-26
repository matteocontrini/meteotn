import type { ImageLayer } from '$lib/map/layer';
import type { Map } from 'maplibre-gl';
import { getImageUrl, IMAGE_BOUNDS, type SatelliteImage } from './images';

const [LEFT, BOTTOM, RIGHT, TOP] = IMAGE_BOUNDS;

function getLayerId(time: number): string {
	return `satellite-${time}`;
}

/** Map layers with one satellite image each. Only one is visible. */
export class SatelliteLayer implements ImageLayer<SatelliteImage> {
	private map?: Map;
	private beforeId?: string;
	private images: SatelliteImage[] = [];
	private index = 0;
	private addedTimes = new Set<number>();
	private shownTime?: number;

	addTo(map: Map, beforeId: string) {
		this.map = map;
		this.beforeId = beforeId;
		this.hideLayersBelow(map, beforeId);
		map.on('sourcedata', ({ sourceId }) => {
			const time = this.images[this.index]?.time;
			if (time !== this.shownTime && sourceId === getLayerId(time)) this.show();
		});
		this.addImages();
	}

	setImages(images: SatelliteImage[]) {
		this.images = images;
		this.addImages();
	}

	setIndex(index: number) {
		this.index = index;
		this.show();
	}

	/** Hide roads, water and land, because the images cover them */
	private hideLayersBelow(map: Map, beforeId: string) {
		for (const { id, type } of map.getStyle().layers) {
			if (id === beforeId) return;
			if (type !== 'background') map.setLayoutProperty(id, 'visibility', 'none');
		}
	}

	private addImages() {
		if (!this.map) return;
		for (const { time, isLoaded } of this.images) {
			if (!isLoaded || this.addedTimes.has(time)) continue;
			const id = getLayerId(time);
			this.map.addSource(id, {
				type: 'image',
				url: getImageUrl(time),
				coordinates: [
					[LEFT, TOP],
					[RIGHT, TOP],
					[RIGHT, BOTTOM],
					[LEFT, BOTTOM]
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
			this.addedTimes.add(time);
		}
		this.show();
	}

	private show() {
		const time = this.images[this.index]?.time;
		// Keep the previous image until the new one is ready, so that the map below doesn't flash
		if (
			this.map &&
			time !== this.shownTime &&
			this.addedTimes.has(time) &&
			this.map.isSourceLoaded(getLayerId(time))
		) {
			this.map.setPaintProperty(getLayerId(time), 'raster-opacity', 1);
			if (this.shownTime !== undefined) {
				this.map.setPaintProperty(getLayerId(this.shownTime), 'raster-opacity', 0);
			}
			this.shownTime = time;
		}
		this.removeOldImages();
	}

	private removeOldImages() {
		const times = new Set(this.images.map((image) => image.time));
		for (const time of this.addedTimes) {
			if (times.has(time) || time === this.shownTime) continue;
			this.map?.removeLayer(getLayerId(time));
			this.map?.removeSource(getLayerId(time));
			this.addedTimes.delete(time);
		}
	}
}
