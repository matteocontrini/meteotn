import * as logger from '$lib/server/logger';
import { getLatestReferenceTime } from '$lib/server/rain-forecast';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		return json(
			{ referenceTime: await getLatestReferenceTime() },
			{ headers: { 'cache-control': 'public, max-age=300, s-maxage=300' } }
		);
	} catch (error) {
		logger.warn(`Rain forecast not available: ${error}`);
		return new Response(null, { status: 502 });
	}
};
