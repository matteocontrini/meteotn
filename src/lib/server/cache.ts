import { getCache, waitUntil } from '@vercel/functions';
import * as logger from '#lib/server/logger.ts';

const DAY = 24 * 60 * 60;

type Entry<T> = { value: T; fetchedAt: number };
type Options = {
	/** Age in seconds after which the data is refreshed */
	refreshAfter?: number;
	/** Age in seconds after which the data is never returned */
	expireAfter?: number;
	/** Wait for the refresh, and return old data only when it fails */
	waitForRefresh?: boolean;
};

/**
 * Keep the result of a slow request in memory and in the Vercel Runtime Cache.
 * Return old data immediately and refresh it in the background, unless `waitForRefresh` is set.
 * Change the key when the shape of the data changes, because entries survive deployments.
 */
export function cached<T>(
	key: string,
	load: () => Promise<T>,
	{ refreshAfter = DAY, expireAfter = 30 * DAY, waitForRefresh = false }: Options = {}
): () => Promise<T> {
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
			await cache.set(key, newEntry, { ttl: expireAfter });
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

	function isOlder(entry: Entry<T>, seconds: number) {
		return Date.now() - entry.fetchedAt > seconds * 1000;
	}

	return async () => {
		if (!entry || isOlder(entry, refreshAfter)) {
			// Another server instance can have newer data
			const stored = await read();
			if (stored && (!entry || stored.fetchedAt > entry.fetchedAt)) entry = stored;
		}
		if (!entry || isOlder(entry, expireAfter)) return (await refresh()).value;
		if (!isOlder(entry, refreshAfter)) return entry.value;

		const { value } = entry;
		const refreshed = refresh().then(
			(newEntry) => newEntry.value,
			(error) => {
				logger.warn(`Refresh failed for "${key}": ${error}`);
				return value;
			}
		);
		if (waitForRefresh) return refreshed;
		waitUntil(refreshed);
		return value;
	};
}
