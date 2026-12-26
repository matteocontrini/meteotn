import { fetchTowns } from '$lib/api';
import { cached } from '$lib/server/cache';

export const getTowns = cached('towns', fetchTowns);
