/** Lowest reflectivity that the map shows, in dBZ */
export const MIN_DBZ = 7;
const MAX_DBZ = 60;

type Stop = { dbz: number; color: [number, number, number] };

const LIGHT_STOPS: Stop[] = [
	{ dbz: 7, color: [173, 212, 242] },
	{ dbz: 15, color: [104, 170, 226] },
	{ dbz: 22, color: [27, 102, 168] },
	{ dbz: 28, color: [38, 150, 110] },
	{ dbz: 34, color: [120, 190, 60] },
	{ dbz: 40, color: [250, 205, 40] },
	{ dbz: 46, color: [240, 120, 20] },
	{ dbz: 52, color: [205, 30, 40] },
	{ dbz: 60, color: [150, 30, 160] }
];

/** Weak rain is dark here, so that it stands out less than strong rain on the dark map */
const DARK_STOPS: Stop[] = [
	{ dbz: 7, color: [36, 78, 122] },
	{ dbz: 15, color: [40, 106, 168] },
	{ dbz: 22, color: [70, 150, 218] },
	{ dbz: 28, color: [48, 176, 132] },
	{ dbz: 34, color: [134, 204, 72] },
	...LIGHT_STOPS.slice(5)
];

function getStops(isDark: boolean): Stop[] {
	return isDark ? DARK_STOPS : LIGHT_STOPS;
}

/** Pixel value of the Meteotrentino files. See docs/radar-and-nowcasting-sources.md */
export function toPixelValue(dbz: number): number {
	return (dbz + 22) * 2;
}

/** Convert mm/h to reflectivity, with the Marshall-Palmer formula */
export function rainToDbz(rain: number): number {
	return 10 * Math.log10(200 * Math.max(0, rain) ** 1.6);
}

function getColor(stops: Stop[], dbz: number): [number, number, number] {
	const next = stops.findIndex((stop) => stop.dbz >= dbz);
	if (next === -1) return stops[stops.length - 1].color;
	if (next === 0) return stops[0].color;

	const [from, to] = [stops[next - 1], stops[next]];
	const ratio = (dbz - from.dbz) / (to.dbz - from.dbz);
	return [0, 1, 2].map((channel) =>
		Math.round(from.color[channel] + (to.color[channel] - from.color[channel]) * ratio)
	) as [number, number, number];
}

/** RGBA color for each of the 256 pixel values */
export function createColorTable(isDark: boolean): Uint8Array {
	const stops = getStops(isDark);
	const table = new Uint8Array(256 * 4);
	for (let value = 0; value < 256; value++) {
		table.set([...getColor(stops, value / 2 - 22), 255], value * 4);
	}
	return table;
}

export function getLegendGradient(isDark: boolean): string {
	const colors = getStops(isDark).map(
		({ dbz, color }) => `rgb(${color.join(' ')}) ${((dbz - MIN_DBZ) / (MAX_DBZ - MIN_DBZ)) * 100}%`
	);
	return `linear-gradient(to right, ${colors.join(', ')})`;
}
