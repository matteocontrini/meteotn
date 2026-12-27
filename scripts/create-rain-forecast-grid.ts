/**
 * Create src/lib/server/rain-forecast-grid.bin.gz: the nearest point of the ICON-CH1 grid for each
 * pixel of the rain forecast. Usage: node scripts/create-rain-forecast-grid.ts
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { FORECAST_BOUNDS, IMAGE_SIZE } from '../src/lib/radar/images.ts';
import { utmToRadians } from '../src/lib/radar/projection.ts';
import { readMessages } from '../src/lib/server/grib.ts';

const ASSETS_URL =
	'https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-forecasting-icon-ch1/assets';
const FILE = 'horizontal_constants_icon-ch1-eps.grib2';
const POINTS = 1147980;
const [LEFT, BOTTOM, RIGHT, TOP] = FORECAST_BOUNDS;
/** Numbers of the coordinates in the file */
const CATEGORY = 191;
const LATITUDE = 1;
const LONGITUDE = 2;
const EARTH_RADIUS = 6371;
/** Size in degrees of the cells that group the points */
const CELL = 0.05;
const MAX_DISTANCE = 1.5;

async function download(url: string): Promise<Response> {
	const response = await fetch(url);
	if (!response.ok) throw new Error(`${url} returned ${response.status}`);
	return response;
}

const { assets }: { assets: { id: string; href: string }[] } = await (
	await download(ASSETS_URL)
).json();
const { href } = assets.find(({ id }) => id === FILE)!;
const messages = [...readMessages(Buffer.from(await (await download(href)).arrayBuffer()))];
const find = (number: number) =>
	messages.find(({ category, parameter }) => category === CATEGORY && parameter === number)!;
const longitude = find(LONGITUDE);
const latitude = find(LATITUDE);

const cells = new Map<string, number[]>();
const getCell = (value: number) => Math.floor(value / CELL);
for (let point = 0; point < POINTS; point++) {
	const key = `${getCell(longitude.getValue(point))},${getCell(latitude.getValue(point))}`;
	if (!cells.has(key)) cells.set(key, []);
	cells.get(key)!.push(point);
}

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
let largestDistance = 0;
const grid = Uint32Array.from({ length: IMAGE_SIZE * IMAGE_SIZE }, (_, pixel) => {
	const x = LEFT + (((pixel % IMAGE_SIZE) + 0.5) * (RIGHT - LEFT)) / IMAGE_SIZE;
	const y = TOP - ((Math.floor(pixel / IMAGE_SIZE) + 0.5) * (TOP - BOTTOM)) / IMAGE_SIZE;
	const [pixelLongitude, pixelLatitude] = utmToRadians(x, y);
	const column = getCell((pixelLongitude * 180) / Math.PI);
	const row = getCell((pixelLatitude * 180) / Math.PI);

	let nearest = -1;
	let nearestDistance = Infinity;
	for (const dx of [-1, 0, 1]) {
		for (const dy of [-1, 0, 1]) {
			for (const point of cells.get(`${column + dx},${row + dy}`) ?? []) {
				const east =
					(toRadians(longitude.getValue(point)) - pixelLongitude) * Math.cos(pixelLatitude);
				const north = toRadians(latitude.getValue(point)) - pixelLatitude;
				const distance = Math.hypot(east, north) * EARTH_RADIUS;
				if (distance < nearestDistance) [nearest, nearestDistance] = [point, distance];
			}
		}
	}
	largestDistance = Math.max(largestDistance, nearestDistance);
	return nearest;
});
if (largestDistance > MAX_DISTANCE) throw new Error('The model does not cover the whole area');

const output = fileURLToPath(
	new URL('../src/lib/server/rain-forecast-grid.bin.gz', import.meta.url)
);
writeFileSync(output, gzipSync(new Uint8Array(grid.buffer), { level: 9 }));
console.log(output);
console.log(`Grid ${longitude.gridId}, largest distance ${largestDistance.toFixed(2)} km`);
