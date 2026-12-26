import { fetchForecasts, fetchIcons, fetchBulletins, type DayData } from '$lib/api';
import { createTownSlug } from '$lib/slug';
import { cached } from '$lib/server/cache';
import * as logger from '$lib/server/logger';
import { getTowns } from '$lib/server/towns';
import { DEFAULT_TOWN_SLUG } from '$lib/site';
import { error, redirect } from '@sveltejs/kit';

const getIcons = cached('icons', fetchIcons);

const DESIGN_COOKIE = 'design';
const SUNSHINE_COOKIE = 'sunshine';

export const load = async ({ params, cookies, url }) => {
	const slug = createTownSlug(params.town || DEFAULT_TOWN_SLUG);

	const [icons, towns] = await Promise.all([getIcons(), getTowns()]);

	const town = towns.find((town) => town.slug === slug);

	if (!town) {
		logger.warn(`Town with slug "${slug}" not found.`);
		error(404);
	}

	if (params.town && params.town !== slug) {
		redirect(308, `/${slug}${url.search}`);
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
