import { getTowns } from '$lib/server/towns';
import { getCanonicalUrl } from '$lib/site';
import type { RequestHandler } from './$types';

const DAY = 24 * 60 * 60;

export const GET: RequestHandler = async () => {
	const towns = await getTowns();
	const urls = towns.map((town) => `\t<url><loc>${getCanonicalUrl(town.slug)}</loc></url>`);

	const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>
`;

	return new Response(sitemap, {
		headers: {
			'content-type': 'application/xml',
			'cache-control': `public, max-age=0, s-maxage=${DAY}`
		}
	});
};
