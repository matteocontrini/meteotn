export const SITE_NAME = 'meteo.tn.it';
export const SITE_URL = 'https://meteo.tn.it';

/** Slug of the town on the homepage when there are no recent towns */
export const DEFAULT_TOWN_SLUG = 'trento';

/** Return the URL that search engines must index: the page of a town, or the homepage */
export function getCanonicalUrl(townSlug = ''): string {
	return `${SITE_URL}/${townSlug}`;
}
