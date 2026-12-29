import { isToday } from '#lib/forecast.ts';
import { parseRecentTowns, RECENT_TOWNS_COOKIE } from '#lib/recent-towns.ts';
import { getAlerts } from '#lib/server/alerts.ts';
import { fetchDays, getIcons, getProvinceForecasts } from '#lib/server/forecasts.ts';
import { optional } from '#lib/server/optional.ts';
import { getProvinceDay } from '#lib/server/province.ts';
import { getMeasurement } from '#lib/server/stations.ts';
import { getTowns } from '#lib/server/towns.ts';
import { DEFAULT_TOWN_SLUG } from '#lib/site.ts';
import { error } from '@sveltejs/kit';

const MAX_OTHER_TOWNS = 4;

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
