import { fetchTowns } from '$lib/server/meteo-report';
import { cached } from '$lib/server/cache';

export const getTowns = cached('towns', fetchTowns);
