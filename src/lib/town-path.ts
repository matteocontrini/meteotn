import { getDateKey, isToday } from '$lib/forecast';

/** Query parameter with the day to open. The town page removes it from the URL */
export const DAY_PARAMETER = 'giorno';

/** Path of the forecast of a town, open on the given day. Pass it to resolve() */
export function getTownPath(slug: string, date?: Date): `/${string}` {
	return date && !isToday(date) ? `/${slug}?${DAY_PARAMETER}=${getDateKey(date)}` : `/${slug}`;
}
