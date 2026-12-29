import { AREAS, IMAGE_INTERVAL, type Area } from '#lib/satellite/images.ts';

const BASE_URL = 'https://view.eumetsat.int/geoserver';
const TIMEOUT = 10_000;
const EARTH_RADIUS = 6378137;

/** Convert degrees to EPSG:3857 */
function toMercator(longitude: number, latitude: number): [number, number] {
	const radians = (latitude * Math.PI) / 180;
	return [
		(EARTH_RADIUS * longitude * Math.PI) / 180,
		EARTH_RADIUS * Math.log(Math.tan(Math.PI / 4 + radians / 2))
	];
}

function getImageUrl(area: Area, time: number): string {
	const { bounds, width } = AREAS[area];
	const [west, south, east, north] = bounds;
	const [left, bottom] = toMercator(west, south);
	const [right, top] = toMercator(east, north);
	const params = new URLSearchParams({
		service: 'WMS',
		version: '1.3.0',
		request: 'GetMap',
		layers: 'mtg_fd:rgb_geocolour',
		styles: '',
		format: 'image/jpeg',
		crs: 'EPSG:3857',
		bbox: [left, bottom, right, top].map((value) => value.toFixed(1)).join(','),
		width: String(width),
		height: String(Math.round((width * (top - bottom)) / (right - left))),
		time: new Date(time).toISOString()
	});
	return `${BASE_URL}/wms?${params}`;
}

/** Read the time of the latest image that EUMETView announces */
async function fetchLatestTime(): Promise<number> {
	const response = await fetch(
		`${BASE_URL}/mtg_fd/rgb_geocolour/ows?service=WMS&version=1.3.0&request=GetCapabilities`,
		{ signal: AbortSignal.timeout(TIMEOUT) }
	);
	if (!response.ok) throw new Error(`EUMETView returned ${response.status}`);
	const [, value = ''] =
		(await response.text()).match(/<Dimension name="time" default="([^"]+)"/) ?? [];
	const time = Date.parse(value);
	if (Number.isNaN(time)) throw new Error('EUMETView returned no time');
	return time;
}

async function downloadImage(area: Area, time: number): Promise<Buffer | null> {
	const response = await fetch(getImageUrl(area, time), { signal: AbortSignal.timeout(TIMEOUT) });
	// EUMETView returns 502, or an XML document with status 200, when there is no image
	if (response.status === 502) return null;
	if (!response.ok) throw new Error(`EUMETView returned ${response.status}`);
	if (response.headers.get('content-type') !== 'image/jpeg') return null;
	return Buffer.from(await response.arrayBuffer());
}

/**
 * Download the EUMETView image of a given time. See docs/satellite-sources.md.
 * Return null when there is no image for that time.
 */
export async function fetchSatelliteImage(area: Area, time: number): Promise<Buffer | null> {
	// Never request an image too early, otherwise EUMETView stores a copy of the previous one
	// and returns it for that time also when the right image is ready
	if (time > (await fetchLatestTime())) return null;

	const [image, previous] = await Promise.all([
		downloadImage(area, time),
		downloadImage(area, time - IMAGE_INTERVAL)
	]);
	// The stored image can still be a copy, if somebody else requested it too early
	if (!image || (previous && image.equals(previous))) return null;
	return image;
}
