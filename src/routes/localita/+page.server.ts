import { isToday } from '$lib/forecast';
import { getIcons, getProvinceForecasts } from '$lib/server/forecasts';
import { optional } from '$lib/server/optional';
import { getTowns } from '$lib/server/towns';
import { getValleys } from '$lib/server/valleys';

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
