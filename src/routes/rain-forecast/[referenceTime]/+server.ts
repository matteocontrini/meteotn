import { RUN_INTERVAL } from '#lib/radar/forecast.ts';
import * as logger from '#lib/server/logger.ts';
import { fetchRainForecast } from '#lib/server/rain-forecast.ts';
import { gzipSync } from 'node:zlib';
import type { RequestHandler } from './$types';

/** MeteoSwiss deletes the files after 24 hours */
const MAX_AGE = 24 * 60 * 60;

export const GET: RequestHandler = async ({ params }) => {
	const referenceTime = Number(params.referenceTime);
	const age = Date.now() - referenceTime;
	if (referenceTime % RUN_INTERVAL !== 0 || !(age >= 0 && age < MAX_AGE * 1000)) {
		return new Response(null, { status: 404 });
	}

	let values: Uint8Array | null;
	try {
		values = await fetchRainForecast(referenceTime);
	} catch (error) {
		logger.warn(`Rain forecast not available: ${error}`);
		return new Response(null, { status: 502 });
	}
	if (!values) {
		return new Response(null, {
			status: 404,
			headers: { 'cache-control': 'public, max-age=60, s-maxage=60' }
		});
	}

	// Compress here, because Vercel compresses only some content types and not this one
	return new Response(new Uint8Array(gzipSync(values)), {
		headers: {
			'content-type': 'application/octet-stream',
			'content-encoding': 'gzip',
			// The forecast of a given run never changes
			'cache-control': `public, max-age=${MAX_AGE}, s-maxage=${MAX_AGE}, immutable`
		}
	});
};
