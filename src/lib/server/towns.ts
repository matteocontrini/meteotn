import { fetchTowns } from '#lib/server/meteo-report.ts';
import { cached } from '#lib/server/cache.ts';

export const getTowns = cached('towns', fetchTowns);
