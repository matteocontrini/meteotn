import { createTownSlug } from '#lib/slug.ts';
import { fetchDays, getIcons } from '#lib/server/forecasts.ts';
import * as logger from '#lib/server/logger.ts';
import { getTowns } from '#lib/server/towns.ts';
import { error, redirect } from '@sveltejs/kit';

const SUNSHINE_COOKIE = 'sunshine';

export const load = async ({ params, cookies, url }) => {
	const slug = createTownSlug(params.town);

	// Redirect other spellings of the page with all towns, like "/località"
	if (slug === 'localita') redirect(308, '/localita');

	const [icons, towns] = await Promise.all([getIcons(), getTowns()]);

	const town = towns.find((town) => town.slug === slug);

	if (!town) {
		logger.warn(`Town with slug "${slug}" not found.`);
		error(404);
	}

	if (params.town !== slug) {
		redirect(308, `/${slug}${url.search}`);
	}

	return {
		town,
		towns,
		icons,
		days: await fetchDays(town.id),
		showSunshine: cookies.get(SUNSHINE_COOKIE) === 'visible'
	};
};
