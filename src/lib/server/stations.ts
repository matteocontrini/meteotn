import type { Town } from '$lib/api';
import { cached } from '$lib/server/cache';

const BASE_URL = 'https://archivio.meteotrentino.it/share';
const TIMEOUT = 2000;
const MINUTE = 60;

const TEMPERATURE = '400.00';
/** Quality codes of missing values. The value is 0 */
const MISSING = [151, 255];

const MAX_READING_AGE = 60 * MINUTE * 1000;
const MAX_DISTANCE = 8;
const MAX_ELEVATION_DIFFERENCE = 200;
/** Difference of elevation in meters that counts as 1 km of distance */
const METERS_PER_KILOMETER = 50;

type ApiStations = {
	features: {
		geometry: { coordinates: [number, number] };
		properties: { code: string; name: string; alt: number | null };
	}[];
};

type ApiLatest = {
	/** Time, value and quality code of each variable */
	stations: Record<string, Record<string, [number, number, number]>>;
};

type Station = {
	code: string;
	name: string;
	longitude: number;
	latitude: number;
	elevation: number;
};

type Reading = { temperature: number; time: number };

export type Measurement = {
	/** Name of the station, or null when it is the same as the town */
	station: string | null;
	temperature: number;
	time: Date;
};

async function fetchJson<T>(path: string): Promise<T> {
	const response = await fetch(`${BASE_URL}/${path}`, { signal: AbortSignal.timeout(TIMEOUT) });
	if (!response.ok) throw new Error(`Meteotrentino returned ${response.status} for ${path}`);
	return response.json();
}

/** Download the list of stations. See docs/station-data-sources.md */
async function fetchStations(): Promise<Station[]> {
	const { features } = await fetchJson<ApiStations>('catalog/stations.json');
	return features.flatMap(({ geometry, properties: { code, name, alt } }) => {
		const [longitude, latitude] = geometry.coordinates;
		return alt === null ? [] : { code, name, longitude, latitude, elevation: alt };
	});
}

/** Download the last temperature of each station */
async function fetchReadings(): Promise<Record<string, Reading>> {
	const { stations } = await fetchJson<ApiLatest>('live/latest.json');
	const readings: Record<string, Reading> = {};
	for (const [code, variables] of Object.entries(stations)) {
		if (!variables[TEMPERATURE]) continue;
		const [time, temperature, quality] = variables[TEMPERATURE];
		if (MISSING.includes(quality) || Date.now() - time > MAX_READING_AGE) continue;
		readings[code] = { temperature, time };
	}
	return readings;
}

const getStations = cached('station-list', fetchStations);

const getReadings = cached('temperatures', fetchReadings, {
	refreshAfter: MINUTE,
	expireAfter: 60 * MINUTE,
	waitForRefresh: true
});

/** Distance in kilometers. It is precise enough for the size of Trentino */
function getDistance(town: Town, station: Station): number {
	const kilometersPerDegree = 111.2;
	const latitude = (town.latitude * Math.PI) / 180;
	return Math.hypot(
		(town.latitude - station.latitude) * kilometersPerDegree,
		(town.longitude - station.longitude) * kilometersPerDegree * Math.cos(latitude)
	);
}

/** Remove the name of the town from names like "Trento (Roncafort)" */
function getShortName(station: string, town: string): string | null {
	if (station.toLowerCase() === town.toLowerCase()) return null;
	const [, prefix, place] = station.match(/^(.+?) \((.+)\)$/) ?? [];
	return prefix === town ? place : station;
}

/** Find the last temperature of the best station for a town, or null when none is close enough */
export async function getMeasurement(town: Town): Promise<Measurement | null> {
	const [stations, readings] = await Promise.all([getStations(), getReadings()]);
	const [best] = stations
		.filter((station) => readings[station.code])
		.map((station) => ({
			station,
			distance: getDistance(town, station),
			difference: Math.abs(town.elevation - station.elevation)
		}))
		.filter(
			({ distance, difference }) =>
				distance <= MAX_DISTANCE && difference <= MAX_ELEVATION_DIFFERENCE
		)
		.sort(
			(a, b) =>
				a.distance +
				a.difference / METERS_PER_KILOMETER -
				(b.distance + b.difference / METERS_PER_KILOMETER)
		);
	if (!best) return null;

	const { code, name } = best.station;
	const { temperature, time } = readings[code];
	return { station: getShortName(name, town.name), temperature, time: new Date(time) };
}
