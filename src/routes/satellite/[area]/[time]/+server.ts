import { AREAS, IMAGE_INTERVAL, type Area } from '#lib/satellite/images.ts';
import * as logger from '#lib/server/logger.ts';
import { fetchSatelliteImage } from '#lib/server/satellite.ts';
import type { RequestHandler } from './$types';

const HOUR = 60 * 60;
const MAX_AGE = 9 * HOUR;

function isArea(value: string): value is Area {
	return Object.hasOwn(AREAS, value);
}

export const GET: RequestHandler = async ({ params }) => {
	const { area } = params;
	const time = Number(params.time);
	const age = Date.now() - time;
	if (!isArea(area) || time % IMAGE_INTERVAL !== 0 || !(age >= 0 && age < MAX_AGE * 1000)) {
		return new Response(null, { status: 404 });
	}

	let image: Buffer | null;
	try {
		image = await fetchSatelliteImage(area, time);
	} catch (error) {
		logger.warn(`Satellite image not available: ${error}`);
		return new Response(null, { status: 502 });
	}
	if (!image) {
		// The image can arrive in a few minutes
		return new Response(null, {
			status: 404,
			headers: { 'cache-control': 'public, max-age=30, s-maxage=30' }
		});
	}

	return new Response(new Uint8Array(image), {
		headers: {
			'content-type': 'image/jpeg',
			// The image of a given time never changes
			'cache-control': `public, max-age=${MAX_AGE}, s-maxage=${MAX_AGE}, immutable`
		}
	});
};
