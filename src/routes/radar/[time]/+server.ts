import { IMAGE_INTERVAL } from '#lib/radar/images.ts';
import * as logger from '#lib/server/logger.ts';
import { fetchRadarImage } from '#lib/server/radar.ts';
import { gzipSync } from 'node:zlib';
import type { RequestHandler } from './$types';

const HOUR = 60 * 60;

export const GET: RequestHandler = async ({ params }) => {
	const time = Number(params.time);
	const age = Date.now() - time;
	if (time % IMAGE_INTERVAL !== 0 || !(age >= 0 && age < 2 * HOUR * 1000)) {
		return new Response(null, { status: 404 });
	}

	let image: Uint8Array | null;
	try {
		image = await fetchRadarImage(time);
	} catch (error) {
		logger.warn(`Radar image not available: ${error}`);
		return new Response(null, { status: 502 });
	}
	if (!image) {
		// The image can arrive in a few seconds
		return new Response(null, {
			status: 404,
			headers: { 'cache-control': 'public, max-age=15, s-maxage=15' }
		});
	}

	// Compress here, because Vercel compresses only some content types and not this one
	return new Response(new Uint8Array(gzipSync(image)), {
		headers: {
			'content-type': 'application/octet-stream',
			'content-encoding': 'gzip',
			// The image of a given time never changes
			'cache-control': `public, max-age=${2 * HOUR}, s-maxage=${2 * HOUR}, immutable`
		}
	});
};
