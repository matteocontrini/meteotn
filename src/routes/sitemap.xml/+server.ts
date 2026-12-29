import { getTowns } from '#lib/server/towns.ts';
import { getCanonicalUrl, SITE_URL } from '#lib/site.ts';
import type { RequestHandler } from './$types';

const DAY = 24 * 60 * 60;

export const GET: RequestHandler = async () => {
	const towns = await getTowns();
	const urls = [
		getCanonicalUrl(),
		`${SITE_URL}/localita`,
		`${SITE_URL}/fonti`,
		...towns.map((town) => getCanonicalUrl(town.slug))
	].map((url) => `\t<url><loc>${url}</loc></url>`);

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
