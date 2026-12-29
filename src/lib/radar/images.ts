import type { MapImage } from '#lib/map/layer.ts';

const MINUTE = 60 * 1000;
const HISTORY = 60 * MINUTE;

export const IMAGE_INTERVAL = 5 * MINUTE;
/** Width and height in pixels */
export const IMAGE_SIZE = 480;
/** Left, bottom, right and top edges in EPSG:32632 */
export const IMAGE_BOUNDS = [549487.32, 5031290.2, 789487.32, 5271290.2] as const;
/** Area of the forecast images, twice as wide and high around the same center */
export const FORECAST_BOUNDS = [429487.32, 4911290.2, 909487.32, 5391290.2] as const;

export type RadarImage = MapImage & {
	/** One value per pixel. See toPixelValue */
	values: Uint8Array;
};

async function fetchImage(time: number): Promise<RadarImage | null> {
	const response = await fetch(`/radar/${time}`);
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Radar image not available: ${response.status}`);
	return { time, isLoaded: true, values: new Uint8Array(await response.arrayBuffer()) };
}

/**
 * Load the images of the last hour that are not in `current`.
 * Call `onload` first with the latest image, then with all of them.
 */
export async function loadImages(
	current: RadarImage[],
	onload: (images: RadarImage[]) => void
): Promise<void> {
	const latest = Math.floor(Date.now() / IMAGE_INTERVAL) * IMAGE_INTERVAL;
	const loadedTimes = new Set(current.map(({ time }) => time));
	const missing = Array.from(
		{ length: HISTORY / IMAGE_INTERVAL },
		(_, index) => latest - index * IMAGE_INTERVAL
	).filter((time) => !loadedTimes.has(time));

	let images = current;
	const add = (loaded: RadarImage[]) => {
		if (loaded.length === 0) return;
		images = [...images, ...loaded].sort((a, b) => a.time - b.time);
		const oldest = images[images.length - 1].time - HISTORY;
		images = images.filter(({ time }) => time > oldest);
		onload(images);
	};

	while (images === current && missing.length > 0) {
		const image = await fetchImage(missing.shift()!);
		if (image) add([image]);
	}
	const results = await Promise.allSettled(missing.map(fetchImage));
	add(
		results.flatMap((result) =>
			result.status === 'fulfilled' && result.value ? [result.value] : []
		)
	);
}

/** Remove repeated images. Meteotrentino sometimes publishes the previous image again. */
export function removeRepeatedImages(images: RadarImage[]): RadarImage[] {
	return images.filter(
		({ values }, index) =>
			index === 0 || values.some((value, pixel) => value !== images[index - 1].values[pixel])
	);
}
