import * as logger from '#lib/server/logger.ts';

/** Return a fallback when data that the page can do without is not available */
export async function optional<T, F>(name: string, value: Promise<T>, fallback: F): Promise<T | F> {
	try {
		return await value;
	} catch (error) {
		logger.warn(`${name} not available: ${error}`);
		return fallback;
	}
}
