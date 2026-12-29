<script lang="ts">
	import type { Town } from '#lib/types.ts';
	import { getCanonicalUrl, SITE_NAME, SITE_URL } from '#lib/site.ts';

	interface Props {
		/** The town of the page, or undefined for the homepage */
		town?: Town;
	}

	let { town }: Props = $props();

	let title = $derived(
		town
			? `Meteo ${town.name}: previsioni a 5 giorni e radar`
			: 'Meteo Trentino: previsioni, radar e satellite'
	);
	let description = $derived(
		town
			? `Previsioni meteo per ${town.name} (${town.elevation} m) per 5 giorni: temperature, pioggia, vento, quota neve, con radar e satellite.`
			: 'Previsioni meteo per il Trentino nei prossimi 5 giorni, con radar, satellite e allerte.'
	);
	let url = $derived(getCanonicalUrl(town?.slug));
	let structuredData = $derived(
		town
			? {
					'@context': 'https://schema.org',
					'@type': 'BreadcrumbList',
					itemListElement: [
						{ '@type': 'ListItem', position: 1, name: SITE_NAME, item: getCanonicalUrl() },
						{ '@type': 'ListItem', position: 2, name: town.name, item: url }
					]
				}
			: {
					'@context': 'https://schema.org',
					'@type': 'WebSite',
					name: SITE_NAME,
					url
				}
	);
	// Escape "<", so that the data can't close the script element
	let structuredDataJson = $derived(JSON.stringify(structuredData).replaceAll('<', '\\u003c'));
</script>

<svelte:head>
	<title>{title}</title>
	<link rel="canonical" href={url} />
	<meta name="description" content={description} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="it_IT" />
	<meta property="og:url" content={url} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content="{SITE_URL}/og-image.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="{SITE_NAME}: previsioni e radar per il Trentino" />
	<meta name="twitter:card" content="summary_large_image" />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html `<script type="application/ld+json">${structuredDataJson}</` + 'script>'}
</svelte:head>
