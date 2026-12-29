import { getDateKey, isToday } from '#lib/forecast.ts';

/** Query parameter with the day to open. The town page removes it from the URL */
export const DAY_PARAMETER = 'giorno';

/** Route of the forecast of a town, open on the given day. Pass it to resolve() with the town */
export function getTownRoute(date: Date): '/[town]' | `/[town]?${string}` {
	return isToday(date) ? '/[town]' : `/[town]?${DAY_PARAMETER}=${getDateKey(date)}`;
}
