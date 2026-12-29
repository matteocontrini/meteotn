import { IMAGE_SIZE, loadImages, removeRepeatedImages, type RadarImage } from './images';

const HOUR = 60 * 60 * 1000;

/** Time between two runs of the model */
export const RUN_INTERVAL = 3 * HOUR;
/** Hours of forecast in a run */
export const FORECAST_HOURS = 33;

/** Load the images of the latest run. Return `current` when there is no newer run. */
async function loadForecast(current: RadarImage[]): Promise<RadarImage[]> {
	const latest = await fetch('/rain-forecast');
	if (!latest.ok) throw new Error(`Rain forecast not available: ${latest.status}`);
	const { referenceTime }: { referenceTime: number } = await latest.json();
	if (current[0]?.time === referenceTime + HOUR) return current;

	const response = await fetch(`/rain-forecast/${referenceTime}`);
	if (!response.ok) throw new Error(`Rain forecast not available: ${response.status}`);
	const values = new Uint8Array(await response.arrayBuffer());
	const length = IMAGE_SIZE * IMAGE_SIZE;
	return Array.from({ length: FORECAST_HOURS }, (_, index) => ({
		time: referenceTime + (index + 1) * HOUR,
		isLoaded: true,
		isForecast: true,
		values: values.subarray(index * length, (index + 1) * length)
	}));
}

/**
 * Load the radar images and the forecast that are not in `current`.
 * One of them can fail without the other.
 */
export async function loadRadarAndForecast(
	current: RadarImage[],
	onload: (images: RadarImage[]) => void
): Promise<void> {
	let radar = current.filter(({ isForecast }) => !isForecast);
	const forecast = current.filter(({ isForecast }) => isForecast);
	const [radarResult, forecastResult] = await Promise.allSettled([
		loadImages(radar, (images) => {
			radar = images;
			onload([...radar, ...forecast]);
		}),
		loadForecast(forecast)
	]);

	if (radarResult.status === 'rejected') console.error(radarResult.reason);
	if (forecastResult.status === 'rejected') console.error(forecastResult.reason);
	else if (forecastResult.value !== forecast) onload([...radar, ...forecastResult.value]);
}

/** Remove the repeated radar images, and the forecast of the hours that the radar already covers */
export function selectImages(images: RadarImage[]): RadarImage[] {
	const radar = removeRepeatedImages(images.filter(({ isForecast }) => !isForecast));
	const latest = radar[radar.length - 1]?.time ?? Date.now();
	return [...radar, ...images.filter(({ isForecast, time }) => isForecast && time > latest)];
}
