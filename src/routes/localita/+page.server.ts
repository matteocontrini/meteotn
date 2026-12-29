import { isToday } from '#lib/forecast.ts';
import { getIcons, getProvinceForecasts } from '#lib/server/forecasts.ts';
import { optional } from '#lib/server/optional.ts';
import { getTowns } from '#lib/server/towns.ts';
import { getValleys } from '#lib/server/valleys.ts';

export const load = async () => {
	const [icons, towns, forecasts] = await Promise.all([
		getIcons(),
		getTowns(),
		optional('Province forecasts', getProvinceForecasts(), [])
	]);

	const today = forecasts.find(({ date }) => isToday(new Date(date)));

	return {
		towns,
		icons,
		date: today ? new Date(today.date) : null,
		valleys: getValleys(towns).map((valley) => ({
			...valley,
			towns: valley.towns.map(({ id, slug, name, elevation }) => ({
				slug,
				name,
				elevation,
				forecast: today?.towns[id] ?? null
			}))
		}))
	};
};
