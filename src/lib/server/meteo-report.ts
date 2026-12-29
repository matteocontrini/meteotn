import { fetchJson } from '#lib/server/fetch-json.ts';
import { createTownSlug } from '#lib/slug.ts';
import type {
	Bulletin,
	DayForecast,
	HourlyForecast,
	IconMappings,
	ProvinceForecast,
	Town
} from '#lib/types.ts';
import { parseISO } from 'date-fns/parseISO';
import { tz } from '@date-fns/tz';

const DATA_URL = 'https://meteo.report/var/data';
const MANAGER_URL = 'https://manager.meteo.report/api';
const TRENTINO_ID = 'fba93146-7192-4190-adab-605435fdeea1';
const TIMEOUT = 5_000;
const HOUR = 60 * 60 * 1000;

type ApiTimeEntry = {
	id: number;
	start: string;
};

type ApiTimes = Record<'1440' | 'instant', ApiTimeEntry[]>;

type ApiIconEntry = {
	id: string;
	icon_day: string;
	icon_night: string;
	name_ita: string;
};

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
	/** Distance of each venue, by ID */
	neighbors: Record<'stations' | 'towns' | 'webcams', Record<string, number>>;
};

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

/** Fetch the start of each day and hour of the forecasts, by ID */
async function fetchTimes() {
	const data = await fetchJson<ApiTimes>(`${DATA_URL}/forecasts/bulletin.json`, TIMEOUT);
	const toMapping = (entries: ApiTimeEntry[]): Record<string, string> =>
		Object.fromEntries(entries.map(({ id, start }) => [id, start]));
	return { daily: toMapping(data['1440']), hourly: toMapping(data.instant) };
}

export async function fetchIcons(): Promise<IconMappings> {
	const data = await fetchJson<ApiIconEntry[]>(`${MANAGER_URL}/sky_conditions/`, TIMEOUT);
	return Object.fromEntries(
		data.map((entry) => [
			entry.id,
			{ day: entry.icon_day, night: entry.icon_night, name: entry.name_ita }
		])
	);
}

export async function fetchForecasts(
	townId: string
): Promise<{ daily: DayForecast[]; hourly: HourlyForecast[] }> {
	const [data, times] = await Promise.all([
		fetchJson<ApiForecast>(`${DATA_URL}/forecasts/${townId}.json`, TIMEOUT),
		fetchTimes()
	]);
	const start = parseLocalDateTime(data.start).getTime();

	const daily = Object.entries(data['1440']).map(([id, entry], index) => {
		const time = times.daily[id];
		return {
			date: time ? parseLocalDateTime(time) : new Date(start + index * 24 * HOUR),
			skyCondition: entry.sky_condition.toLowerCase(),
			temperatureMinimum: entry.temperature_minimum,
			temperatureMaximum: entry.temperature_maximum,
			rainFall: entry.rain_fall
		};
	});
	const hourly = Object.entries(data['180']).map(([id, entry], index) => {
		const time = times.hourly[id];
		return {
			time: time ? parseLocalDateTime(time) : new Date(start + index * 3 * HOUR),
			temperature: entry.temperature,
			skyCondition: entry.sky_condition.toLowerCase(),
			rainProbability: entry.rain_probability,
			rainFall: entry.rain_fall,
			sunshineDuration: entry.sunshine_duration,
			windSpeed: entry.wind_speed,
			windGust: entry.wind_gust,
			windDirection: entry.wind_direction,
			snowLevel: entry.snow_level,
			freezingLevel: entry.freezing_level
		};
	});

	return { daily, hourly };
}

/** Fetch the forecasts of all the given towns, for each day */
export async function fetchProvinceForecasts(townIds: string[]): Promise<ProvinceForecast[]> {
	const { daily } = await fetchTimes();
	const signal = AbortSignal.timeout(TIMEOUT);
	const days = await Promise.all(
		Object.entries(daily).map(async ([id, start]) => {
			const url = `${DATA_URL}/forecasts/${id}.json`;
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

export async function fetchTowns(): Promise<Town[]> {
	// Filter in the API, because the full list takes about 10 seconds
	const url = `${MANAGER_URL}/venues/?id_region=${TRENTINO_ID}&id_venue_type=2`;
	const data = await fetchJson<ApiVenueEntry[]>(url, TIMEOUT);
	return data.map((entry) => ({
		id: entry.id,
		name: entry.name_ita,
		elevation: entry.elevation,
		latitude: entry.lat,
		longitude: entry.lon,
		slug: createTownSlug(entry.name_ita),
		nearbyTowns: Object.entries(entry.neighbors.towns).map(([id, distance]) => ({ id, distance }))
	}));
}

export async function fetchBulletins(): Promise<Bulletin[]> {
	const data = await fetchJson<ApiBulletinEntry[]>(
		`${DATA_URL}/bulletins/it/bulletins.json`,
		TIMEOUT
	);
	return data
		.filter((entry) => entry.id_venue === TRENTINO_ID)
		.map((entry) => ({
			start: parseLocalDateTime(entry.start),
			end: parseLocalDateTime(entry.end),
			lastUpdate: parseLocalDateTime(entry.last_update),
			content: entry.value
		}));
}
