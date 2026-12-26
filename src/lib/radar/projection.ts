const EQUATOR_RADIUS = 6378137;
const ECCENTRICITY = 0.00669437999014;
const SCALE = 0.9996;
const FALSE_EASTING = 500000;
const CENTRAL_MERIDIAN = (9 * Math.PI) / 180;

/** Convert EPSG:32632 (UTM zone 32N) to longitude and latitude in radians */
export function utmToRadians(easting: number, northing: number): [number, number] {
	const e2 = ECCENTRICITY;
	const e4 = e2 * e2;
	const e6 = e4 * e2;
	const second = e2 / (1 - e2);
	const mu = northing / SCALE / (EQUATOR_RADIUS * (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));
	const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
	const footprint =
		mu +
		((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
		((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
		((151 * e1 ** 3) / 96) * Math.sin(6 * mu);

	const sin = Math.sin(footprint);
	const cos = Math.cos(footprint);
	const tan = Math.tan(footprint);
	const c = second * cos ** 2;
	const t = tan ** 2;
	const n = EQUATOR_RADIUS / Math.sqrt(1 - e2 * sin ** 2);
	const r = (EQUATOR_RADIUS * (1 - e2)) / (1 - e2 * sin ** 2) ** 1.5;
	const d = (easting - FALSE_EASTING) / (n * SCALE);

	const latitude =
		footprint -
		((n * tan) / r) *
			(d ** 2 / 2 -
				((5 + 3 * t + 10 * c - 4 * c ** 2 - 9 * second) * d ** 4) / 24 +
				((61 + 90 * t + 298 * c + 45 * t ** 2 - 252 * second - 3 * c ** 2) * d ** 6) / 720);
	const longitude =
		CENTRAL_MERIDIAN +
		(d -
			((1 + 2 * t + c) * d ** 3) / 6 +
			((5 - 2 * c + 28 * t - 3 * c ** 2 + 8 * second + 24 * t ** 2) * d ** 5) / 120) /
			cos;
	return [longitude, latitude];
}

/** Convert EPSG:32632 to Web Mercator coordinates between 0 and 1 */
export function utmToMercator(easting: number, northing: number): [number, number] {
	const [longitude, latitude] = utmToRadians(easting, northing);
	return [
		0.5 + longitude / (2 * Math.PI),
		0.5 - Math.log(Math.tan(Math.PI / 4 + latitude / 2)) / (2 * Math.PI)
	];
}
