import { isToday } from '$lib/forecast';
import { parseRecentTowns, RECENT_TOWNS_COOKIE } from '$lib/recent-towns';
import { getAlerts } from '$lib/server/alerts';
import { fetchDays, getIcons, getProvinceForecasts } from '$lib/server/forecasts';
import * as logger from '$lib/server/logger';
import { getProvinceDay } from '$lib/server/province';
import { getMeasurement } from '$lib/server/stations';
import { getTowns } from '$lib/server/towns';
import { DEFAULT_TOWN_SLUG } from '$lib/site';
import { error } from '@sveltejs/kit';

const MAX_OTHER_TOWNS = 4;

/** Return a fallback when data that the page can do without is not available */
async function optional<T, F>(name: string, value: Promise<T>, fallback: F): Promise<T | F> {
	try {
		return await value;
	} catch (error) {
		logger.warn(`${name} not available: ${error}`);
		return fallback;
	}
}

export const load = async ({ cookies }) => {
	const [icons, towns] = await Promise.all([getIcons(), getTowns()]);

	const findTown = (slug: string) => towns.find((town) => town.slug === slug);
	const [lastTown, ...otherTowns] = parseRecentTowns(cookies.get(RECENT_TOWNS_COOKIE))
		.map(findTown)
		.filter((town) => town !== undefined);
	const town = lastTown ?? findTown(DEFAULT_TOWN_SLUG);
	if (!town) error(500);

	const [days, measurement, forecasts, alerts] = await Promise.all([
		fetchDays(town.id),
		optional('Measurement', getMeasurement(town), null),
		optional('Province forecasts', getProvinceForecasts(), []),
		optional('Alerts', getAlerts(), null)
	]);

	const today = forecasts.find(({ date }) => isToday(new Date(date)));

	return {
		town,
		towns,
		icons,
		days,
		measurement,
		alerts,
		provinceDays: days.map(({ date }) => getProvinceDay(forecasts, towns, date)),
		recentTowns: otherTowns.slice(0, MAX_OTHER_TOWNS).map(({ id, slug, name }) => ({
			slug,
			name,
			forecast: today?.towns[id] ?? null
		}))
	};
};
