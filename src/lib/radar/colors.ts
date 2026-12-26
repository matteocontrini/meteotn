/** Lowest reflectivity that the map shows, in dBZ */
export const MIN_DBZ = 7;
const MAX_DBZ = 60;

const STOPS: { dbz: number; color: [number, number, number] }[] = [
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

/** Pixel value of the Meteotrentino files. See docs/radar-and-nowcasting-sources.md */
export function toPixelValue(dbz: number): number {
	return (dbz + 22) * 2;
}

function getColor(dbz: number): [number, number, number] {
	const next = STOPS.findIndex((stop) => stop.dbz >= dbz);
	if (next === -1) return STOPS[STOPS.length - 1].color;
	if (next === 0) return STOPS[0].color;

	const [from, to] = [STOPS[next - 1], STOPS[next]];
	const ratio = (dbz - from.dbz) / (to.dbz - from.dbz);
	return [0, 1, 2].map((channel) =>
		Math.round(from.color[channel] + (to.color[channel] - from.color[channel]) * ratio)
	) as [number, number, number];
}

/** RGBA color for each of the 256 pixel values */
export function createColorTable(): Uint8Array {
	const table = new Uint8Array(256 * 4);
	for (let value = 0; value < 256; value++) {
		table.set([...getColor(value / 2 - 22), 255], value * 4);
	}
	return table;
}

export const LEGEND_GRADIENT = `linear-gradient(to right, ${STOPS.map(
	({ dbz, color }) => `rgb(${color.join(' ')}) ${((dbz - MIN_DBZ) / (MAX_DBZ - MIN_DBZ)) * 100}%`
).join(', ')})`;
