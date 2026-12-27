/** Cookie with the slugs of the last opened towns, most recent first */
export const RECENT_TOWNS_COOKIE = 'recent-towns';

const SEPARATOR = '.';
const MAX_RECENT_TOWNS = 6;
const MAX_AGE = 60 * 60 * 24 * 365;
const OLD_STORAGE_KEY = 'meteotn-recent-towns';

export function parseRecentTowns(cookie: string | undefined): string[] {
	return cookie ? cookie.split(SEPARATOR).slice(0, MAX_RECENT_TOWNS) : [];
}

function saveRecentTowns(slugs: string[]) {
	const value = slugs.slice(0, MAX_RECENT_TOWNS).join(SEPARATOR);
	document.cookie = `${RECENT_TOWNS_COOKIE}=${value}; path=/; max-age=${MAX_AGE}; samesite=lax`;
}

/** Move the recent towns from the local storage, used until December 2026, to the cookie */
export function importStoredTowns(): string[] {
	try {
		const stored = localStorage.getItem(OLD_STORAGE_KEY);
		if (!stored) return [];
		localStorage.removeItem(OLD_STORAGE_KEY);

		const towns: { slug: string }[] = JSON.parse(stored);
		const slugs = towns.map((town) => town.slug);
		saveRecentTowns(slugs);
		return slugs;
	} catch {
		return [];
	}
}

export function getRecentTowns(): string[] {
	const cookie = document.cookie
		.split('; ')
		.find((entry) => entry.startsWith(`${RECENT_TOWNS_COOKIE}=`));
	return cookie
		? parseRecentTowns(cookie.slice(RECENT_TOWNS_COOKIE.length + 1))
		: importStoredTowns();
}

export function addRecentTown(slug: string) {
	saveRecentTowns([slug, ...getRecentTowns().filter((recent) => recent !== slug)]);
}
