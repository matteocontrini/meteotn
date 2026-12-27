import { getDateKey, isToday } from '$lib/forecast';

/** Path of the forecast of a town, open on the given day. Pass it to resolve() */
export function getTownPath(slug: string, date?: Date): `/${string}` {
	return date && !isToday(date) ? `/${slug}?giorno=${getDateKey(date)}` : `/${slug}`;
}
