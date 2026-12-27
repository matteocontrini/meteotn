import type { Map } from 'maplibre-gl';

/** Left, bottom, right and top edges in degrees */
export type Bounds = [number, number, number, number];

export type MapImage = {
	time: number;
	/** False when the image is listed but not downloaded yet */
	isLoaded: boolean;
	isForecast?: boolean;
};

/** Images on the map, one for each time */
export interface ImageLayer<T extends MapImage> {
	addTo(map: Map, beforeId: string): void;
	setImages(images: T[]): void;
	/** Select the image to show */
	setIndex(index: number): void;
}
