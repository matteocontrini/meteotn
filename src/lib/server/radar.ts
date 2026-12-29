import { IMAGE_BOUNDS, IMAGE_INTERVAL, IMAGE_SIZE } from '#lib/radar/images.ts';

const NO_DATA = 255;
const TIMEOUT = 10_000;

/**
 * Download the Meteotrentino image of a given time. See docs/radar-and-nowcasting-sources.md.
 * Return null when there is no image for that time.
 */
export async function fetchRadarImage(time: number): Promise<Uint8Array | null> {
	// Each file is replaced after one hour, so the name contains only the minute
	const minute = new Date(time).getUTCMinutes();
	const response = await fetch(`https://www.meteotrentino.it/radar/${minute}.tif`, {
		signal: AbortSignal.timeout(TIMEOUT)
	});
	if (response.status === 404) return null;
	if (!response.ok) throw new Error(`Meteotrentino returned ${response.status}`);

	const lastModified = Date.parse(response.headers.get('last-modified') ?? '');
	if (Math.floor(lastModified / IMAGE_INTERVAL) * IMAGE_INTERVAL !== time) return null;
	return parseGeoTiff(await response.arrayBuffer());
}

/** Read an uncompressed GeoTIFF with one byte per pixel */
function parseGeoTiff(buffer: ArrayBuffer): Uint8Array {
	const view = new DataView(buffer);
	if (view.getUint16(0) !== 0x4949) throw new Error('Unsupported TIFF byte order');

	const directory = view.getUint32(4, true);
	const tags = new Map<number, number[]>();
	for (let index = 0; index < view.getUint16(directory, true); index++) {
		const entry = directory + 2 + index * 12;
		const type = view.getUint16(entry + 2, true);
		const count = view.getUint32(entry + 4, true);
		const size = { 3: 2, 4: 4, 12: 8 }[type];
		if (!size) continue;

		const start = size * count <= 4 ? entry + 8 : view.getUint32(entry + 8, true);
		const values = Array.from({ length: count }, (_, item) => {
			const offset = start + item * size;
			if (type === 3) return view.getUint16(offset, true);
			return type === 4 ? view.getUint32(offset, true) : view.getFloat64(offset, true);
		});
		tags.set(view.getUint16(entry, true), values);
	}

	const isSupported =
		tags.get(256)?.[0] === IMAGE_SIZE &&
		tags.get(257)?.[0] === IMAGE_SIZE &&
		tags.get(258)?.[0] === 8 &&
		tags.get(259)?.[0] === 1;
	const offsets = tags.get(273);
	const lengths = tags.get(279);
	const [pixelWidth = 0] = tags.get(33550) ?? [];
	const [, , , left = 0, top = 0] = tags.get(33922) ?? [];
	if (!isSupported || !offsets || !lengths) throw new Error('Unsupported radar image');

	const [expectedLeft, , expectedRight, expectedTop] = IMAGE_BOUNDS;
	const isSameArea =
		Math.abs(left - expectedLeft) < 1 &&
		Math.abs(top - expectedTop) < 1 &&
		Math.abs(left + pixelWidth * IMAGE_SIZE - expectedRight) < 1;
	if (!isSameArea) throw new Error('The radar image covers a different area');

	const values = new Uint8Array(IMAGE_SIZE * IMAGE_SIZE);
	let position = 0;
	offsets.forEach((offset, strip) => {
		values.set(new Uint8Array(buffer, offset, lengths[strip]), position);
		position += lengths[strip];
	});
	return values.map((value) => (value === NO_DATA ? 0 : value));
}
