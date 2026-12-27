/**
 * Create the relief images of Trentino in src/lib/assets from elevation tiles.
 * Usage: node scripts/create-relief.ts. It needs the cwebp command. See docs/relief-map-sources.md
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { inflateSync } from 'node:zlib';
import { getReliefPosition, RELIEF_ASPECT_RATIO, RELIEF_BOUNDS } from '../src/lib/map/relief.ts';

type Color = [number, number, number];
type Theme = {
	/** Color of the province at 0 m and at 3200 m */
	low: Color;
	high: Color;
	light: Color;
	shade: Color;
	outside: Color;
	outsideShade: Color;
	outsideLight: Color;
	lake: Color;
	border: Color;
};

const TILES_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const ZOOM = 10;
const TILE_SIZE = 256;
/** Size of an elevation pixel in Trentino, in meters */
const PIXEL_SIZE = 106;
const WIDTH = 1600;
const HEIGHT = Math.round(WIDTH / RELIEF_ASPECT_RATIO);
const VERTICAL_SCALE = 1.5;
/** Direction of the light: from the top left */
const LIGHT = [-0.5, -0.55, 0.67];
/** Level of Lake Garda in meters, and the area to search for it */
const LAKE_LEVEL = 69;
const [LAKE_RIGHT, LAKE_TOP] = getReliefPosition(10.9, 45.89);
const BORDER_WIDTH = 2;
const QUALITY = 80;

const THEMES: Record<string, Theme> = {
	light: {
		low: [227, 238, 244],
		high: [255, 255, 255],
		light: [255, 255, 255],
		shade: [143, 171, 185],
		outside: [242, 248, 254],
		outsideShade: [218, 223, 229],
		outsideLight: [242, 248, 254],
		lake: [169, 205, 234],
		border: [120, 150, 166]
	},
	dark: {
		low: [32, 56, 67],
		high: [58, 86, 99],
		light: [92, 122, 136],
		shade: [13, 27, 35],
		outside: [15, 31, 40],
		outsideShade: [9, 19, 26],
		outsideLight: [24, 44, 54],
		lake: [33, 80, 116],
		border: [122, 151, 165]
	}
};

const ring: [number, number][] = JSON.parse(
	readFileSync(new URL('../src/lib/map/trentino.json', import.meta.url), 'utf8')
).coordinates[0];
const border = ring.map(([longitude, latitude]) => {
	const [x, y] = getReliefPosition(longitude, latitude);
	return [x * WIDTH, y * HEIGHT];
});

/** Decode a PNG image with 8 bits for each of the red, green and blue channels */
function decodePng(png: Buffer): Buffer {
	const chunks: Buffer[] = [];
	for (let offset = 8; offset < png.length; ) {
		const length = png.readUInt32BE(offset);
		const type = png.toString('latin1', offset + 4, offset + 8);
		const data = png.subarray(offset + 8, offset + 8 + length);
		const isSupported = data[8] === 8 && data[9] === 2 && data[12] === 0;
		if (type === 'IHDR' && !isSupported) throw new Error('Unsupported PNG format');
		if (type === 'IDAT') chunks.push(data);
		offset += length + 12;
	}

	const lines = inflateSync(Buffer.concat(chunks));
	const stride = TILE_SIZE * 3;
	const pixels = Buffer.alloc(stride * TILE_SIZE);
	for (let y = 0; y < TILE_SIZE; y++) {
		const filter = lines[y * (stride + 1)];
		for (let x = 0; x < stride; x++) {
			const position = y * stride + x;
			const left = x >= 3 ? pixels[position - 3] : 0;
			const up = y > 0 ? pixels[position - stride] : 0;
			const corner = x >= 3 && y > 0 ? pixels[position - stride - 3] : 0;
			const predicted = [0, left, up, (left + up) >> 1, getPaeth(left, up, corner)][filter];
			pixels[position] = lines[y * (stride + 1) + 1 + x] + predicted;
		}
	}
	return pixels;
}

function getPaeth(left: number, up: number, corner: number): number {
	const estimate = left + up - corner;
	const distances = [left, up, corner].map((value) => Math.abs(estimate - value));
	return [left, up, corner][distances.indexOf(Math.min(...distances))];
}

/** Download the elevation of the area, with one value for each pixel of the tiles */
async function downloadElevation() {
	const scale = 2 ** ZOOM;
	const [left, right] = [RELIEF_BOUNDS.left, RELIEF_BOUNDS.right].map((x) => Math.floor(x * scale));
	const [top, bottom] = [RELIEF_BOUNDS.top, RELIEF_BOUNDS.bottom].map((y) => Math.floor(y * scale));
	const columns = right - left + 1;
	const rows = bottom - top + 1;
	const width = columns * TILE_SIZE;
	const height = rows * TILE_SIZE;
	const elevation = new Float64Array(width * height);

	await Promise.all(
		Array.from({ length: columns * rows }, async (_, index) => {
			const column = index % columns;
			const row = Math.floor(index / columns);
			const url = `${TILES_URL}/${ZOOM}/${left + column}/${top + row}.png`;
			const response = await fetch(url);
			if (!response.ok) throw new Error(`${url} returned ${response.status}`);
			const pixels = decodePng(Buffer.from(await response.arrayBuffer()));
			for (let pixel = 0; pixel < TILE_SIZE ** 2; pixel++) {
				const [red, green, blue] = pixels.subarray(pixel * 3, pixel * 3 + 3);
				const x = column * TILE_SIZE + (pixel % TILE_SIZE);
				const y = row * TILE_SIZE + Math.floor(pixel / TILE_SIZE);
				elevation[y * width + x] = red * 256 + green + blue / 256 - 32768;
			}
		})
	);

	return {
		elevation,
		width,
		height,
		offsetX: (RELIEF_BOUNDS.left * scale - left) * TILE_SIZE,
		offsetY: (RELIEF_BOUNDS.top * scale - top) * TILE_SIZE,
		step: ((RELIEF_BOUNDS.right - RELIEF_BOUNDS.left) * scale * TILE_SIZE) / WIDTH
	};
}

/** Remove small details with a 5-pixel filter in both directions */
function smooth(values: Float64Array, width: number, height: number): Float64Array {
	const weights = [0.06, 0.24, 0.4, 0.24, 0.06];
	const filter = (source: Float64Array, stepX: number, stepY: number) =>
		source.map((_, index) => {
			const x = index % width;
			const y = Math.floor(index / width);
			return weights.reduce((sum, weight, position) => {
				const nearX = Math.max(0, Math.min(width - 1, x + (position - 2) * stepX));
				const nearY = Math.max(0, Math.min(height - 1, y + (position - 2) * stepY));
				return sum + weight * source[nearY * width + nearX];
			}, 0);
		});
	return filter(filter(values, 1, 0), 0, 1);
}

/** Light on each pixel: 1 on flat land, less in the shade, more on slopes that face the light */
function getHillshade(elevation: Float64Array, width: number, height: number): Float64Array {
	const smoothed = smooth(elevation, width, height);
	const at = (x: number, y: number) =>
		smoothed[Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))];
	return smoothed.map((_, index) => {
		const x = index % width;
		const y = Math.floor(index / width);
		const slopeX = ((at(x + 1, y) - at(x - 1, y)) / (2 * PIXEL_SIZE)) * VERTICAL_SCALE;
		const slopeY = ((at(x, y + 1) - at(x, y - 1)) / (2 * PIXEL_SIZE)) * VERTICAL_SCALE;
		const light = -slopeX * LIGHT[0] - slopeY * LIGHT[1] + LIGHT[2];
		return Math.max(0, light / Math.hypot(slopeX, slopeY, 1) / LIGHT[2]);
	});
}

/** Find the columns of a row that are inside the province */
function getInside(y: number): Uint8Array {
	const crossings = border
		.slice(1)
		.flatMap(([x2, y2], index) => {
			const [x1, y1] = border[index];
			return y1 > y !== y2 > y ? [x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)] : [];
		})
		.sort((a, b) => a - b);
	return Uint8Array.from(
		{ length: WIDTH },
		(_, x) => crossings.filter((crossing) => crossing <= x + 0.5).length % 2
	);
}

/** Opacity of the border line on each pixel */
function getBorderOpacity(): Float64Array {
	const opacity = new Float64Array(WIDTH * HEIGHT);
	const reach = BORDER_WIDTH / 2 + 1;
	border.slice(1).forEach(([x2, y2], index) => {
		const [x1, y1] = border[index];
		const length = (x2 - x1) ** 2 + (y2 - y1) ** 2 || 1;
		for (let y = Math.floor(Math.min(y1, y2) - reach); y <= Math.max(y1, y2) + reach; y++) {
			for (let x = Math.floor(Math.min(x1, x2) - reach); x <= Math.max(x1, x2) + reach; x++) {
				const [px, py] = [x + 0.5, y + 0.5];
				const ratio = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / length;
				const nearest = Math.max(0, Math.min(1, ratio));
				const distance = Math.hypot(px - x1 - nearest * (x2 - x1), py - y1 - nearest * (y2 - y1));
				const value = Math.max(0, Math.min(1, BORDER_WIDTH / 2 + 0.5 - distance));
				opacity[y * WIDTH + x] = Math.max(opacity[y * WIDTH + x], value);
			}
		}
	});
	return opacity;
}

function mix(from: Color, to: Color, amount: number): Color {
	const ratio = Math.max(0, Math.min(1, amount));
	return from.map((value, channel) => value + (to[channel] - value) * ratio) as Color;
}

const { elevation, width, height, offsetX, offsetY, step } = await downloadElevation();
const hillshade = getHillshade(elevation, width, height);
const lake = elevation.map((value) => (value < LAKE_LEVEL ? 1 : 0));
const borderOpacity = getBorderOpacity();

/** Read a value between the pixels of the elevation tiles */
function sample(values: Float64Array, x: number, y: number): number {
	const sourceX = Math.max(0, offsetX + (x + 0.5) * step - 0.5);
	const sourceY = Math.max(0, offsetY + (y + 0.5) * step - 0.5);
	const [column, row] = [Math.floor(sourceX), Math.floor(sourceY)];
	const [ratioX, ratioY] = [sourceX - column, sourceY - row];
	const at = (dx: number, dy: number) =>
		values[Math.min(height - 1, row + dy) * width + Math.min(width - 1, column + dx)];
	return (
		(at(0, 0) * (1 - ratioX) + at(1, 0) * ratioX) * (1 - ratioY) +
		(at(0, 1) * (1 - ratioX) + at(1, 1) * ratioX) * ratioY
	);
}

for (const [name, theme] of Object.entries(THEMES)) {
	const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
	for (let y = 0; y < HEIGHT; y++) {
		const inside = getInside(y + 0.5);
		for (let x = 0; x < WIDTH; x++) {
			const light = sample(hillshade, x, y);
			let color: Color;
			if (inside[x]) {
				color = mix(theme.low, theme.high, sample(elevation, x, y) / 3200);
				color =
					light < 1
						? mix(color, theme.shade, (1 - light) * 0.65)
						: mix(color, theme.light, (light - 1) * 1.4);
			} else {
				color =
					light < 1
						? mix(theme.outside, theme.outsideShade, 1 - light)
						: mix(theme.outside, theme.outsideLight, light - 1);
			}
			if (x < LAKE_RIGHT * WIDTH && y > LAKE_TOP * HEIGHT) {
				color = mix(color, theme.lake, (sample(lake, x, y) - 0.25) * 2);
			}
			color = mix(color, theme.border, borderOpacity[y * WIDTH + x]);
			pixels.set(color.map(Math.round), (y * WIDTH + x) * 3);
		}
	}

	const output = fileURLToPath(new URL(`../src/lib/assets/relief-${name}.webp`, import.meta.url));
	const image = Buffer.concat([Buffer.from(`P6\n${WIDTH} ${HEIGHT}\n255\n`), pixels]);
	execFileSync('cwebp', ['-quiet', '-q', String(QUALITY), '-o', output, '--', '-'], {
		input: image
	});
	console.log(output);
}
