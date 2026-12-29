import { read } from '$app/server';
import { MIN_DBZ, rainToDbz, toPixelValue } from '#lib/radar/colors.ts';
import { FORECAST_HOURS, RUN_INTERVAL } from '#lib/radar/forecast.ts';
import { IMAGE_SIZE } from '#lib/radar/images.ts';
import { gunzipSync } from 'node:zlib';
import { cached } from './cache';
import gridUrl from './rain-forecast-grid.bin.gz?url';
import { readMessage } from './grib';

const SEARCH_URL = 'https://data.geo.admin.ch/api/stac/v1/search';
const COLLECTION = 'ch.meteoschweiz.ogd-forecasting-icon-ch1';
/** Grid that rain-forecast-grid.bin.gz was created for */
const GRID_ID = '17643da2574959b644d254a3cd6e2bc0';
const SEARCH_TIMEOUT = 5_000;
const DOWNLOAD_TIMEOUT = 20_000;
const PARALLEL_DOWNLOADS = 6;
const RUNS_TO_CHECK = 4;
const MINUTE = 60;
const HOUR = 60 * MINUTE;

type SearchResult = {
	features: {
		properties: { 'forecast:horizon': string };
		assets: Record<string, { href: string }>;
	}[];
};

/** Find the files of a run, in order from hour 0. Return null when some are not available yet. */
async function findFiles(referenceTime: number): Promise<string[] | null> {
	const response = await fetch(SEARCH_URL, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({
			collections: [COLLECTION],
			'forecast:reference_datetime': new Date(referenceTime).toISOString().replace('.000', ''),
			'forecast:variable': 'TOT_PREC',
			'forecast:perturbed': false,
			limit: 100
		}),
		signal: AbortSignal.timeout(SEARCH_TIMEOUT)
	});
	if (!response.ok) throw new Error(`MeteoSwiss returned ${response.status}`);

	const { features }: SearchResult = await response.json();
	const files: string[] = [];
	for (const { properties, assets } of features) {
		const [, days, hours] = properties['forecast:horizon'].match(/^P(\d+)DT(\d+)H/) ?? [];
		files[Number(days) * 24 + Number(hours)] = Object.values(assets)[0].href;
	}
	const isComplete = Array.from({ length: FORECAST_HOURS + 1 }, (_, hour) => files[hour]).every(
		Boolean
	);
	return isComplete ? files : null;
}

/** Find the reference time of the latest complete run */
async function fetchLatestReferenceTime(): Promise<number> {
	const newest = Math.floor(Date.now() / RUN_INTERVAL) * RUN_INTERVAL;
	for (let index = 0; index < RUNS_TO_CHECK; index++) {
		const referenceTime = newest - index * RUN_INTERVAL;
		if (await findFiles(referenceTime)) return referenceTime;
	}
	throw new Error('MeteoSwiss has no complete run');
}

export const getLatestReferenceTime = cached(
	'rain-forecast-reference-time',
	fetchLatestReferenceTime,
	{
		refreshAfter: MINUTE,
		expireAfter: 24 * HOUR,
		waitForRefresh: true
	}
);

/** Download the rain since the start of the run, in mm for each pixel */
async function fetchTotals(url: string, grid: Uint32Array): Promise<Float32Array> {
	const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT) });
	if (!response.ok) throw new Error(`MeteoSwiss returned ${response.status}`);
	const { gridId, getValue } = readMessage(Buffer.from(await response.arrayBuffer()));
	if (gridId !== GRID_ID) throw new Error('MeteoSwiss changed the grid of the model');
	return Float32Array.from(grid, getValue);
}

/** Read the nearest point of the model for each pixel */
async function readGrid(): Promise<Uint32Array> {
	const content = gunzipSync(await read(gridUrl).arrayBuffer());
	return new Uint32Array(new Uint8Array(content).buffer);
}

/**
 * Download the hourly rain of an ICON-CH1 run, with the same pixel values as the radar.
 * See docs/radar-map.md. Return null when the run is not available.
 */
export async function fetchRainForecast(referenceTime: number): Promise<Uint8Array | null> {
	const files = await findFiles(referenceTime);
	if (!files) return null;

	const grid = await readGrid();
	const totals: Float32Array[] = [];
	for (let hour = 0; hour <= FORECAST_HOURS; hour += PARALLEL_DOWNLOADS) {
		const urls = files.slice(hour, Math.min(hour + PARALLEL_DOWNLOADS, FORECAST_HOURS + 1));
		totals.push(...(await Promise.all(urls.map((url) => fetchTotals(url, grid)))));
	}

	const length = IMAGE_SIZE * IMAGE_SIZE;
	const values = new Uint8Array(length * FORECAST_HOURS);
	for (let hour = 1; hour <= FORECAST_HOURS; hour++) {
		for (let pixel = 0; pixel < length; pixel++) {
			const dbz = rainToDbz(totals[hour][pixel] - totals[hour - 1][pixel]);
			if (dbz < MIN_DBZ) continue;
			values[(hour - 1) * length + pixel] = Math.min(254, Math.round(toPixelValue(dbz)));
		}
	}
	return values;
}
