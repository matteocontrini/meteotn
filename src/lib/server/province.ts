import type { ProvinceForecast, Town, TownForecast } from '#lib/types.ts';
import { getDateKey } from '#lib/forecast.ts';
import { getReliefPosition } from '#lib/map/relief.ts';
import { DEFAULT_TOWN_SLUG } from '#lib/site.ts';

type MapTown = {
	slug: string;
	/** Name for the map, when it is different from the full name. It can have line breaks. */
	label?: string;
	phoneLabel?: string;
	/** Hide the town on the small map */
	isDesktopOnly?: boolean;
};

const MAP_TOWNS: MapTown[] = [
	{ slug: 'passo-del-tonale', phoneLabel: 'Passo\ndel Tonale' },
	{ slug: 'madonna-di-campiglio', label: 'Madonna\ndi Campiglio', isDesktopOnly: true },
	{ slug: 'cles' },
	{ slug: 'andalo', isDesktopOnly: true },
	{ slug: 'tione-di-trento', label: 'Tione' },
	{ slug: 'storo', isDesktopOnly: true },
	{ slug: 'riva-del-garda' },
	{ slug: 'rovereto', isDesktopOnly: true },
	{ slug: 'ala', isDesktopOnly: true },
	{ slug: 'trento' },
	{ slug: 'lavarone', isDesktopOnly: true },
	{ slug: 'borgo-valsugana', phoneLabel: 'Borgo\nValsugana' },
	{ slug: 'passo-manghen', isDesktopOnly: true },
	{ slug: 'cavalese' },
	{ slug: 'canazei' },
	{ slug: 'san-martino-di-castrozza', label: 'San Martino\ndi Castrozza' }
];

export type MapPlace = {
	slug: string;
	label: string;
	phoneLabel: string;
	isDesktopOnly: boolean;
	/** Position on the relief image, from 0 to 1 */
	x: number;
	y: number;
	forecast: TownForecast;
};

/** The highest or lowest value of the province, and the towns that have it */
export type Extreme = { value: number; towns: string[] };

export type ProvinceDay = {
	places: MapPlace[];
	warmest: Extreme;
	coldest: Extreme;
	/** Freezing level in Trento */
	freezingLevel: number | null;
};

const mapSlugs = MAP_TOWNS.map(({ slug }) => slug);

export function getProvinceDay(
	forecasts: ProvinceForecast[],
	towns: Town[],
	date: Date
): ProvinceDay | null {
	const forecast = forecasts.find((day) => getDateKey(new Date(day.date)) === getDateKey(date));
	if (!forecast) return null;

	// Put the towns of the map first, because they are the best known
	const entries = towns
		.filter((town) => forecast.towns[town.id])
		.map((town) => ({ town, forecast: forecast.towns[town.id] }))
		.sort((a, b) => Number(isOnMap(b.town)) - Number(isOnMap(a.town)));
	if (entries.length === 0) return null;

	const getExtreme = (
		key: 'temperatureMaximum' | 'temperatureMinimum',
		select: (...values: number[]) => number
	): Extreme => {
		const value = select(...entries.map((entry) => entry.forecast[key]));
		return {
			value,
			towns: entries.filter((entry) => entry.forecast[key] === value).map(({ town }) => town.name)
		};
	};

	return {
		places: MAP_TOWNS.flatMap(({ slug, label, phoneLabel, isDesktopOnly = false }) => {
			const entry = entries.find(({ town }) => town.slug === slug);
			if (!entry) return [];
			const { name, longitude, latitude } = entry.town;
			const [x, y] = getReliefPosition(longitude, latitude);
			return {
				slug,
				label: label ?? name,
				phoneLabel: phoneLabel ?? label ?? name,
				isDesktopOnly,
				x,
				y,
				forecast: entry.forecast
			};
		}),
		warmest: getExtreme('temperatureMaximum', Math.max),
		coldest: getExtreme('temperatureMinimum', Math.min),
		freezingLevel:
			entries.find(({ town }) => town.slug === DEFAULT_TOWN_SLUG)?.forecast.freezingLevel ?? null
	};
}

function isOnMap(town: Town): boolean {
	return mapSlugs.includes(town.slug);
}
