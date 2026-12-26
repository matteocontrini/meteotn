import type { Bounds } from '$lib/map/layer';

const MINUTE = 60 * 1000;
const HISTORY = 180 * MINUTE;
/** Age of the oldest image that can be the latest one */
const MAX_AGE = 120 * MINUTE;

export const IMAGE_INTERVAL = 10 * MINUTE;
export const IMAGE_BOUNDS: Bounds = [5.5, 42.8, 15, 48.5];

export type SatelliteImage = {
	time: number;
	isLoaded: boolean;
};

export function getImageUrl(time: number): string {
	return `/satellite/${time}`;
}

/** Download an image to the browser cache. Return false when there is no image for that time. */
async function preloadImage(time: number): Promise<boolean> {
	const response = await fetch(getImageUrl(time));
	await response.arrayBuffer();
	if (response.status === 404) return false;
	if (!response.ok) throw new Error(`Satellite image not available: ${response.status}`);
	return true;
}

async function findLatestTime(previous: number): Promise<number> {
	const newest = Math.floor(Date.now() / IMAGE_INTERVAL) * IMAGE_INTERVAL;
	const oldest = Math.max(previous + IMAGE_INTERVAL, newest - MAX_AGE);
	for (let time = newest; time >= oldest; time -= IMAGE_INTERVAL) {
		if (await preloadImage(time)) return time;
	}
	return previous;
}

/**
 * Load the latest image and list the other times of the last 3 hours.
 * Load the other images too when `mustLoadAll` is true.
 */
export async function loadImages(
	current: SatelliteImage[],
	mustLoadAll: boolean,
	onload: (images: SatelliteImage[]) => void
): Promise<void> {
	const previous = current[current.length - 1]?.time ?? 0;
	const latest = await findLatestTime(previous);
	if (latest === 0) return;

	const loadedTimes = new Set(current.filter(({ isLoaded }) => isLoaded).map(({ time }) => time));
	const loadedCount = loadedTimes.size;
	loadedTimes.add(latest);
	const times = Array.from(
		{ length: HISTORY / IMAGE_INTERVAL + 1 },
		(_, index) => latest - HISTORY + index * IMAGE_INTERVAL
	);

	if (!mustLoadAll) {
		if (latest === previous) return;
		onload(times.map((time) => ({ time, isLoaded: loadedTimes.has(time) })));
		return;
	}

	const missing = times.filter((time) => !loadedTimes.has(time));
	const results = await Promise.allSettled(missing.map(preloadImage));
	results.forEach((result, index) => {
		if (result.status === 'fulfilled' && result.value) loadedTimes.add(missing[index]);
	});
	if (loadedTimes.size === loadedCount && current.every(({ isLoaded }) => isLoaded)) return;
	onload(times.filter((time) => loadedTimes.has(time)).map((time) => ({ time, isLoaded: true })));
}
