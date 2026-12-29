import type { Bounds, MapImage } from '#lib/map/layer.ts';

const MINUTE = 60 * 1000;
const HISTORY = 360 * MINUTE;
/** Age of the oldest image that can be the latest one */
const MAX_AGE = 120 * MINUTE;

export const IMAGE_INTERVAL = 10 * MINUTE;

/** Images of the same time for two areas. The alps have more detail. */
export const AREAS = {
	europe: { bounds: [-20, 32, 42, 60], width: 1200 },
	alps: { bounds: [2, 40.5, 20, 50.5], width: 1200 }
} satisfies Record<string, { bounds: Bounds; width: number }>;

export type Area = keyof typeof AREAS;

export function getImageUrl(area: Area, time: number): string {
	return `/satellite/${area}/${time}`;
}

/** Download an image to the browser cache. Return false when there is no image for that time. */
export async function preloadImage(area: Area, time: number): Promise<boolean> {
	const response = await fetch(getImageUrl(area, time));
	await response.arrayBuffer();
	if (response.status === 404) return false;
	if (!response.ok) throw new Error(`Satellite image not available: ${response.status}`);
	return true;
}

async function findLatestTime(previous: number): Promise<number> {
	const newest = Math.floor(Date.now() / IMAGE_INTERVAL) * IMAGE_INTERVAL;
	const oldest = Math.max(previous + IMAGE_INTERVAL, newest - MAX_AGE);
	for (let time = newest; time >= oldest; time -= IMAGE_INTERVAL) {
		if (await preloadImage('europe', time)) return time;
	}
	return previous;
}

/**
 * Load the latest image and list the other times of the last 6 hours.
 * When `mustLoadAll` is true, load the other images too and call `onload` after each of them.
 */
export async function loadImages(
	current: MapImage[],
	onload: (images: MapImage[]) => void,
	mustLoadAll: boolean
): Promise<void> {
	const previous = current[current.length - 1]?.time ?? 0;
	const latest = await findLatestTime(previous);
	if (latest === 0) return;

	const loadedTimes = new Set(current.filter(({ isLoaded }) => isLoaded).map(({ time }) => time));
	loadedTimes.add(latest);
	const times = Array.from(
		{ length: HISTORY / IMAGE_INTERVAL + 1 },
		(_, index) => latest - HISTORY + index * IMAGE_INTERVAL
	);
	const list = () => times.map((time) => ({ time, isLoaded: loadedTimes.has(time) }));

	if (!mustLoadAll) {
		if (latest !== previous) onload(list());
		return;
	}

	const missing = times.filter((time) => !loadedTimes.has(time)).reverse();
	const isFirstTime = current.some(({ isLoaded }) => !isLoaded);
	let hasNewImages = latest !== previous;
	await Promise.allSettled(
		missing.map(async (time) => {
			if (!(await preloadImage('europe', time))) return;
			loadedTimes.add(time);
			hasNewImages = true;
			if (isFirstTime) onload(list());
		})
	);
	// Remove the times without an image
	if (hasNewImages || isFirstTime) onload(list().filter(({ isLoaded }) => isLoaded));
}
