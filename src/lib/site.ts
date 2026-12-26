export const SITE_NAME = 'meteo.tn.it';
export const SITE_URL = 'https://meteo.tn.it';

/** Slug of the town on the homepage */
export const DEFAULT_TOWN_SLUG = 'trento';

/** Return the URL that search engines must index. The default town uses the homepage. */
export function getCanonicalUrl(townSlug: string): string {
	return `${SITE_URL}/${townSlug === DEFAULT_TOWN_SLUG ? '' : townSlug}`;
}
