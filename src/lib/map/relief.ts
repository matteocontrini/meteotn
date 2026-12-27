/** Edges of the relief image in degrees. Run scripts/create-relief.ts after a change. */
const WEST = 10.3;
const EAST = 12.12;
const NORTH = 46.6;
const SOUTH = 45.6;

/** Convert degrees to the Web Mercator plane, from 0 to 1 */
function toMercator(longitude: number, latitude: number): [number, number] {
	const radians = (latitude * Math.PI) / 180;
	return [(longitude + 180) / 360, (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2];
}

const [LEFT, TOP] = toMercator(WEST, NORTH);
const [RIGHT, BOTTOM] = toMercator(EAST, SOUTH);

/** Edges of the relief image on the Web Mercator plane, from 0 to 1 */
export const RELIEF_BOUNDS = { left: LEFT, top: TOP, right: RIGHT, bottom: BOTTOM };

export const RELIEF_ASPECT_RATIO = (RIGHT - LEFT) / (BOTTOM - TOP);

/** Position on the relief image, from 0 to 1, starting at the top left corner */
export function getReliefPosition(longitude: number, latitude: number): [number, number] {
	const [x, y] = toMercator(longitude, latitude);
	return [(x - LEFT) / (RIGHT - LEFT), (y - TOP) / (BOTTOM - TOP)];
}
