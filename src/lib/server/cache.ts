import { getCache, waitUntil } from '@vercel/functions';
import * as logger from '$lib/server/logger';

const DAY = 24 * 60 * 60;
const REFRESH_INTERVAL = DAY * 1000;
const EXPIRATION = 30 * DAY;

type Entry<T> = { value: T; fetchedAt: number };

/**
 * Keep the result of a slow request in memory and in the Vercel Runtime Cache.
 * Return old data immediately and refresh it in the background.
 * Change the key when the shape of the data changes, because entries survive deployments.
 */
export function cached<T>(key: string, load: () => Promise<T>): () => Promise<T> {
	// Vercel Hobby projects share one cache
	const cache = getCache({ namespace: 'meteotn' });
	let entry: Entry<T> | null = null;
	let pendingRefresh: Promise<Entry<T>> | null = null;

	async function read(): Promise<Entry<T> | null> {
		try {
			return (await cache.get(key)) as Entry<T> | null;
		} catch (error) {
			logger.warn(`Cache read failed for "${key}": ${error}`);
			return null;
		}
	}

	async function write(newEntry: Entry<T>) {
		try {
			await cache.set(key, newEntry, { ttl: EXPIRATION });
		} catch (error) {
			logger.warn(`Cache write failed for "${key}": ${error}`);
		}
	}

	async function fetchEntry() {
		const newEntry = { value: await load(), fetchedAt: Date.now() };
		entry = newEntry;
		waitUntil(write(newEntry));
		return newEntry;
	}

	function refresh() {
		pendingRefresh ??= fetchEntry().finally(() => (pendingRefresh = null));
		return pendingRefresh;
	}

	return async () => {
		entry ??= await read();
		if (!entry) return (await refresh()).value;

		if (Date.now() - entry.fetchedAt > REFRESH_INTERVAL) {
			waitUntil(refresh().catch((error) => logger.warn(`Refresh failed for "${key}": ${error}`)));
		}
		return entry.value;
	};
}
