import { getDateKey } from '#lib/forecast.ts';
import { cached } from '#lib/server/cache.ts';
import {
	fetchBulletins,
	fetchForecasts,
	fetchIcons,
	fetchProvinceForecasts
} from '#lib/server/meteo-report.ts';
import { optional } from '#lib/server/optional.ts';
import { getTowns } from '#lib/server/towns.ts';
import type { DayData } from '#lib/types.ts';

const MINUTE = 60;
const HOUR = 60 * MINUTE;

export const getIcons = cached('icons', fetchIcons);

export const getProvinceForecasts = cached(
	'province-forecasts',
	async () => fetchProvinceForecasts((await getTowns()).map((town) => town.id)),
	{ refreshAfter: 15 * MINUTE, expireAfter: 24 * HOUR, waitForRefresh: true }
);

/** Fetch the forecasts of a town and the bulletins, from today */
export async function fetchDays(townId: string): Promise<DayData[]> {
	const [{ daily, hourly }, bulletins] = await Promise.all([
		fetchForecasts(townId),
		optional('Bulletins', fetchBulletins(), null)
	]);
	const today = getDateKey(new Date());

	return daily
		.filter(({ date }) => getDateKey(date) >= today)
		.map(({ date, ...dailyForecast }) => ({
			date,
			dailyForecast,
			hourlyForecasts: hourly.filter(({ time }) => getDateKey(time) === getDateKey(date)),
			bulletin: bulletins && bulletins.find(({ start, end }) => date >= start && date <= end)
		}));
}
