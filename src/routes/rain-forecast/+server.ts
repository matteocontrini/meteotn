import * as logger from '#lib/server/logger.ts';
import { getLatestReferenceTime } from '#lib/server/rain-forecast.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	try {
		return Response.json(
			{ referenceTime: await getLatestReferenceTime() },
			{ headers: { 'cache-control': 'public, max-age=300, s-maxage=300' } }
		);
	} catch (error) {
		logger.warn(`Rain forecast not available: ${error}`);
		return new Response(null, { status: 502 });
	}
};
