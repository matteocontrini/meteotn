import { fetchJson } from '$lib/server/fetch-json';
import { createTownSlug } from '$lib/slug';
import { parseISO } from 'date-fns/parseISO';
import { tz } from '@date-fns/tz';

const trentinoVenueId = 'fba93146-7192-4190-adab-605435fdeea1';
const TIMEOUT = 5_000;

/**
 * Parses a datetime string as Italian local time (Europe/Rome timezone).
 * The API returns timestamps like "2026-01-27T01:00:00" which represent Italian local time.
 * We parse them with Europe/Rome timezone to get the correct UTC moment.
 *
 * Example: "2026-01-27T01:00:00" (01:00 CET/UTC+1) → "2026-01-27T00:00:00Z" (00:00 UTC)
 */
function parseLocalDateTime(dateString: string): Date {
	return parseISO(dateString, { in: tz('Europe/Rome') });
}

type ApiTimeEntry = {
	id: number;
	start: string;
};

export type TimeIdMappings = {
	daily: Record<number, string>;
	hourly: Record<number, string>;
};

export async function fetchTimeIdMappings() {
	const data = await fetchJson<Record<'1440' | 'instant', ApiTimeEntry[]>>(
		'https://meteo.report/var/data/forecasts/bulletin.json',
		TIMEOUT
	);

	const toMapping = (entries: ApiTimeEntry[]) =>
		entries.reduce(
			(acc, curr) => {
				acc[curr.id] = curr.start;
				return acc;
			},
			{} as Record<number, string>
		);

	return {
		daily: toMapping(data['1440']),
		hourly: toMapping(data.instant)
	};
}

type ApiIconEntry = {
	id: string;
	icon_day: string;
	icon_night: string;
	name_ita: string;
};

export type IconMappings = Record<string, { day: string; night: string; name: string }>;

export async function fetchIcons() {
	const data = await fetchJson<ApiIconEntry[]>(
		'https://manager.meteo.report/api/sky_conditions/',
		TIMEOUT
	);
	// Convert array to Record with icon IDs as keys
	return data.reduce((acc: IconMappings, curr: ApiIconEntry) => {
		acc[curr.id] = {
			day: curr.icon_day,
			night: curr.icon_night,
			name: curr.name_ita
		};
		return acc;
	}, {} as IconMappings) as IconMappings;
}

type ApiDailyForecastEntry = {
	rain_fall: number;
	wind_gust: number;
	fresh_snow: number;
	snow_level: number;
	wind_speed: number;
	sky_condition: string;
	freezing_level: number;
	wind_direction: number;
	rain_probability: number;
	sunshine_duration: number;
	temperature_maximum: number;
	temperature_minimum: number;
};

type ApiHourlyForecastEntry = {
	temperature: number;
	rain_fall: number;
	wind_gust: number;
	fresh_snow: number;
	snow_level: number;
	wind_speed: number;
	sky_condition: string;
	freezing_level: number;
	wind_direction: number;
	rain_probability: number;
	sunshine_duration: number;
};

type ApiForecast = {
	start: string;
	'1440': Record<string, ApiDailyForecastEntry>;
	'180': Record<string, ApiHourlyForecastEntry>;
};

export type DayForecast = {
	date: Date;
	skyCondition: string;
	temperatureMinimum: number;
	temperatureMaximum: number;
	rainFall: number;
};

export type HourlyForecast = {
	time: Date;
	temperature: number;
	skyCondition: string;
	rainProbability: number;
	rainFall: number;
	freshSnow: number;
	sunshineDuration: number;
	windSpeed: number;
	windGust: number;
	windDirection: number;
	snowLevel: number;
	freezingLevel: number;
};

export type DayData = {
	date: Date;
	dailyForecast: {
		skyCondition: string;
		temperatureMinimum: number;
		temperatureMaximum: number;
		rainFall: number;
	};
	hourlyForecasts: HourlyForecast[];
	/** Null when the bulletins are not available, undefined when there is none for the day */
	bulletin?: Bulletin | null;
};

export async function fetchForecasts(venueId: string) {
	const [data, timeMappings] = await Promise.all([
		fetchJson<ApiForecast>(`https://meteo.report/var/data/forecasts/${venueId}.json`, TIMEOUT),
		fetchTimeIdMappings()
	]);

	const start = parseLocalDateTime(data.start);

	const daily = Object.keys(data['1440'] as Record<string, ApiDailyForecastEntry>).map(
		(key, index) =>
			({
				date: timeMappings.daily[Number(key)]
					? parseLocalDateTime(timeMappings.daily[Number(key)])
					: new Date(start.getTime() + index * 24 * 60 * 60 * 1000),
				skyCondition: data['1440'][key].sky_condition.toLowerCase(),
				temperatureMinimum: data['1440'][key].temperature_minimum,
				temperatureMaximum: data['1440'][key].temperature_maximum,
				rainFall: data['1440'][key].rain_fall
			}) as DayForecast
	);
	const hourly = Object.keys(data['180'] as Record<string, ApiHourlyForecastEntry>).map(
		(key, index) =>
			({
				time: timeMappings.hourly[Number(key)]
					? parseLocalDateTime(timeMappings.hourly[Number(key)])
					: new Date(start.getTime() + index * 3 * 60 * 60 * 1000),
				temperature: data['180'][key].temperature,
				skyCondition: data['180'][key].sky_condition.toLowerCase(),
				rainProbability: data['180'][key].rain_probability,
				rainFall: data['180'][key].rain_fall,
				freshSnow: data['180'][key].fresh_snow,
				sunshineDuration: data['180'][key].sunshine_duration,
				windSpeed: data['180'][key].wind_speed,
				windGust: data['180'][key].wind_gust,
				windDirection: data['180'][key].wind_direction,
				snowLevel: data['180'][key].snow_level,
				freezingLevel: data['180'][key].freezing_level
			}) as HourlyForecast
	);

	return { daily, hourly };
}

/**
 * Daily forecast of a town. The rain is missing on purpose, because the files with all towns
 * have different values from the file of each town.
 */
export type TownForecast = {
	skyCondition: string;
	temperatureMinimum: number;
	temperatureMaximum: number;
	freezingLevel: number;
};

/** Forecasts of all towns for one day. The date is a string, so that the value can be cached. */
export type ProvinceForecast = {
	date: string;
	towns: Record<string, TownForecast>;
};

/** Fetch the forecasts of all the given towns, for each day */
export async function fetchProvinceForecasts(townIds: string[]): Promise<ProvinceForecast[]> {
	const { daily } = await fetchTimeIdMappings();
	const signal = AbortSignal.timeout(TIMEOUT);
	const days = await Promise.all(
		Object.entries(daily).map(async ([id, start]) => {
			const url = `https://meteo.report/var/data/forecasts/${id}.json`;
			const res = await fetch(url, { signal });
			// The list of times has one more day than the forecasts
			if (res.status === 404) return null;
			if (!res.ok) throw new Error(`${url} returned ${res.status}`);
			const data: Record<string, ApiDailyForecastEntry | undefined> = await res.json();

			const towns: ProvinceForecast['towns'] = {};
			for (const townId of townIds) {
				const entry = data[townId];
				if (!entry) continue;
				towns[townId] = {
					skyCondition: entry.sky_condition.toLowerCase(),
					temperatureMinimum: entry.temperature_minimum,
					temperatureMaximum: entry.temperature_maximum,
					freezingLevel: entry.freezing_level
				};
			}
			return { date: parseLocalDateTime(start).toISOString(), towns };
		})
	);
	return days.filter((day) => day !== null);
}

type ApiVenueEntry = {
	id: string;
	elevation: number;
	lat: number;
	lon: number;
	name_deu: string;
	name_eng: string;
	name_ita: string;
	name_lld: string;
	id_venue_type: string;
	id_region: string;
	/*
	 "neighbors": {
			"stations": {
					"fc712a13-de08-40e9-86bb-053654df98ec": 5.919597150829918,
					"271a96e6-85a2-4344-8ec7-27a8410786d6": 8.620260249174157,
					"1586c771-505c-49db-9b3b-32b83df63202": 12.180616573407981
			},
			"towns": {... },
			"webcams": { ... }
		}
	 */
	neighbors: Record<'stations' | 'towns' | 'webcams', Record<string, number>>;
};

export type NearbyVenue = {
	id: string;
	distance: number;
};

export type Town = {
	id: string;
	name: string;
	slug: string;
	elevation: number;
	latitude: number;
	longitude: number;
	nearbyTowns: NearbyVenue[];
};

export async function fetchTowns() {
	// Filter in the API, because the full list takes about 10 seconds
	const url = `https://manager.meteo.report/api/venues/?id_region=${trentinoVenueId}&id_venue_type=2`;
	const data = await fetchJson<ApiVenueEntry[]>(url, TIMEOUT);
	return data.map(
		(entry: ApiVenueEntry) =>
			({
				id: entry.id,
				name: entry.name_ita,
				elevation: entry.elevation,
				latitude: entry.lat,
				longitude: entry.lon,
				slug: createTownSlug(entry.name_ita),
				nearbyTowns: Object.entries(entry.neighbors.towns).map(([id, distance]) => ({
					id,
					distance
				}))
			}) as Town
	) as Town[];
}

type ApiBulletinEntry = {
	id: number;
	id_time_layout: number;
	start: string;
	end: string;
	author: string;
	id_venue: string;
	last_update: string;
	value: string;
};

export type Bulletin = {
	start: Date;
	end: Date;
	lastUpdate: Date;
	content: string;
};

export async function fetchBulletins() {
	const data = await fetchJson<ApiBulletinEntry[]>(
		'https://meteo.report/var/data/bulletins/it/bulletins.json',
		TIMEOUT
	);
	return data
		.filter((entry: ApiBulletinEntry) => entry.id_venue === trentinoVenueId)
		.map(
			(entry: ApiBulletinEntry) =>
				({
					start: parseLocalDateTime(entry.start),
					end: parseLocalDateTime(entry.end),
					lastUpdate: parseLocalDateTime(entry.last_update),
					content: entry.value
				}) as Bulletin
		) as Bulletin[];
}
