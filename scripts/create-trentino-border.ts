/**
 * Create src/lib/map/trentino.json from the ISTAT boundaries.
 * Usage: node scripts/create-trentino-border.ts. See docs/trentino-border.md
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { utmToRadians } from '../src/lib/radar/projection.ts';

type Point = [number, number];

const YEAR = 2026;
const URL = `https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/${YEAR}/Limiti0101${YEAR}_g.zip`;
const LAYER = `ProvCM0101${YEAR}_g/ProvCM0101${YEAR}_g_WGS84`;
const PROVINCE = 'Trento';
/** Highest distance in meters between the original border and the simplified one */
const TOLERANCE = 50;
/** About 10 m */
const DECIMALS = 4;
const OUTPUT = new globalThis.URL('../src/lib/map/trentino.json', import.meta.url);

async function download(): Promise<{ shp: Buffer; dbf: Buffer }> {
	const response = await fetch(URL);
	if (!response.ok) throw new Error(`ISTAT returned ${response.status}`);

	const directory = mkdtempSync(join(tmpdir(), 'istat-'));
	try {
		const zip = join(directory, 'boundaries.zip');
		writeFileSync(zip, Buffer.from(await response.arrayBuffer()));
		const [shp, dbf] = ['shp', 'dbf'].map((extension) =>
			execFileSync('unzip', ['-p', zip, `${LAYER}.${extension}`], { maxBuffer: 100 * 1024 ** 2 })
		);
		return { shp, dbf };
	} finally {
		rmSync(directory, { recursive: true });
	}
}

/** Find the position of the province in the dBASE table */
function findProvince(dbf: Buffer): number {
	const count = dbf.readUInt32LE(4);
	const headerLength = dbf.readUInt16LE(8);
	const recordLength = dbf.readUInt16LE(10);

	// The first byte of each record is the deletion flag
	let start = 1;
	for (let field = 32; dbf[field] !== 0x0d; field += 32) {
		const name = dbf.toString('latin1', field, field + 11).replace(/\0.*$/, '');
		const length = dbf[field + 16];
		if (name === 'DEN_PROV') {
			for (let index = 0; index < count; index++) {
				const offset = headerLength + index * recordLength + start;
				if (dbf.toString('utf8', offset, offset + length).trim() === PROVINCE) return index;
			}
		}
		start += length;
	}
	throw new Error(`${PROVINCE} not found`);
}

/** Read the outer ring of a polygon from the shapefile, in EPSG:32632 */
function readRing(shp: Buffer, index: number): Point[] {
	let offset = 100;
	for (let skipped = 0; skipped < index; skipped++) {
		offset += 8 + shp.readUInt32BE(offset + 4) * 2;
	}
	const content = offset + 8;
	const partCount = shp.readUInt32LE(content + 36);
	const pointCount = shp.readUInt32LE(content + 40);
	if (partCount !== 1) throw new Error(`The border has ${partCount} parts instead of 1`);

	const points = content + 44 + partCount * 4;
	return Array.from({ length: pointCount }, (_, point) => [
		shp.readDoubleLE(points + point * 16),
		shp.readDoubleLE(points + point * 16 + 8)
	]);
}

function getDistance([x, y]: Point, [x1, y1]: Point, [x2, y2]: Point): number {
	const [dx, dy] = [x2 - x1, y2 - y1];
	const length = dx * dx + dy * dy;
	const ratio = length === 0 ? 0 : ((x - x1) * dx + (y - y1) * dy) / length;
	const nearest = Math.max(0, Math.min(1, ratio));
	return Math.hypot(x - x1 - nearest * dx, y - y1 - nearest * dy);
}

/** Remove points with the Douglas-Peucker algorithm */
function simplify(points: Point[], tolerance: number): Point[] {
	if (points.length < 3) return points;
	const [first, last] = [points[0], points[points.length - 1]];
	let farthest = 0;
	let distance = 0;
	for (let index = 1; index < points.length - 1; index++) {
		const current = getDistance(points[index], first, last);
		if (current > distance) [farthest, distance] = [index, current];
	}
	if (distance <= tolerance) return [first, last];
	return [
		...simplify(points.slice(0, farthest + 1), tolerance).slice(0, -1),
		...simplify(points.slice(farthest), tolerance)
	];
}

function toGeoJson(ring: Point[]): string {
	const coordinates = ring.map(([x, y]) =>
		utmToRadians(x, y).map((value) => Number(((value * 180) / Math.PI).toFixed(DECIMALS)))
	);
	return JSON.stringify({ type: 'Polygon', coordinates: [coordinates] });
}

function getArea(ring: Point[]): number {
	const sum = ring
		.slice(1)
		.reduce((total, [x, y], index) => total + ring[index][0] * y - x * ring[index][1], 0);
	return Math.abs(sum) / 2 / 1e6;
}

const { shp, dbf } = await download();
const ring = readRing(shp, findProvince(dbf));
console.log(`Area: ${getArea(ring).toFixed(0)} km²`);
console.table(
	[0, 50, 100, 200].map((tolerance) => {
		const simplified = simplify(ring, tolerance);
		const json = toGeoJson(simplified);
		return {
			'Tolerance (m)': tolerance,
			Points: simplified.length,
			'Size (kB)': (json.length / 1000).toFixed(1),
			'Compressed (kB)': (gzipSync(json).length / 1000).toFixed(1)
		};
	})
);
writeFileSync(OUTPUT, `${toGeoJson(simplify(ring, TOLERANCE))}\n`);
