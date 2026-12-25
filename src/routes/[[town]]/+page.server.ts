import {
	fetchForecasts,
	fetchIcons,
	type IconMappings,
	fetchTowns,
	type Town,
	fetchBulletins,
	type DayData
} from '$lib/api';
import { createTownSlug } from '$lib/slug';
import * as logger from '$lib/server/logger';
import { error, redirect } from '@sveltejs/kit';

let iconsCache: IconMappings | null = null;
let townsCache: Town[] | null = null;

const DESIGN_COOKIE = 'design';
const SUNSHINE_COOKIE = 'sunshine';

export const load = async ({ params, cookies }) => {
	let { town: slug } = params;
	if (!slug) {
		slug = 'trento';
	}

	slug = createTownSlug(slug);

	const [icons, towns] = await Promise.all([
		iconsCache ?? fetchIcons(),
		townsCache ?? fetchTowns()
	]);
	iconsCache = icons;
	townsCache = towns;

	const town = towns.find((town) => town.slug === slug);

	if (!town) {
		logger.warn(`Town with slug "${slug}" not found.`);
		error(404);
	}

	const [{ daily: forecast, hourly: hourlyForecast }, bulletins] = await Promise.all([
		fetchForecasts(town.id),
		fetchBulletins()
	]);

	const dateKey = (date: Date) =>
		new Intl.DateTimeFormat('en-CA', {
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			timeZone: 'Europe/Rome'
		}).format(date);

	// Organize data by day
	const allDays: DayData[] = forecast.map((dailyForecast) => {
		const hourlyForecasts = hourlyForecast.filter(
			(hourly) => dateKey(hourly.time) === dateKey(dailyForecast.date)
		);

		// Find bulletin that applies to this day
		const bulletin = bulletins.find((b) => {
			return dailyForecast.date >= b.start && dailyForecast.date <= b.end;
		});

		return {
			date: dailyForecast.date,
			dailyForecast: {
				skyCondition: dailyForecast.skyCondition,
				temperatureMinimum: dailyForecast.temperatureMinimum,
				temperatureMaximum: dailyForecast.temperatureMaximum,
				rainFall: dailyForecast.rainFall
			},
			hourlyForecasts,
			bulletin
		};
	});
	const today = dateKey(new Date());
	const days = allDays.filter((day) => dateKey(day.date) >= today);

	return {
		town,
		towns,
		icons,
		days,
		isClassicDesign: cookies.get(DESIGN_COOKIE) === 'classic',
		showSunshine: cookies.get(SUNSHINE_COOKIE) === 'visible'
	};
};

export const actions = {
	design: async ({ request, cookies, url }) => {
		const data = await request.formData();

		if (data.get('design') === 'classic') {
			cookies.set(DESIGN_COOKIE, 'classic', { path: '/', maxAge: 60 * 60 * 24 * 365 });
		} else {
			cookies.delete(DESIGN_COOKIE, { path: '/' });
		}

		redirect(303, url.pathname);
	}
};
