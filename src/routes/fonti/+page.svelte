<script lang="ts">
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import HomeLink from '../home-link.svelte';
	import PageFooter from '../page-footer.svelte';

	interface Source {
		label: string;
		links: { name: string; url: string }[];
		note?: string;
		isCreativeCommons?: boolean;
	}

	const groups: { title: string; sources: Source[] }[] = [
		{
			title: 'Dati meteo',
			sources: [
				{
					label: 'Previsioni e bollettini',
					links: [
						{
							name: 'Provincia autonoma di Trento',
							url: 'https://dati.trentino.it/dataset/previsioni-meteorologiche-locali-per-la-provincia-di-trento'
						}
					],
					isCreativeCommons: true
				},
				{
					label: 'Dati in tempo reale',
					links: [
						{
							name: 'Archivio dati Meteo Trentino',
							url: 'https://archivio.meteotrentino.it/share/'
						}
					],
					isCreativeCommons: true
				},
				{
					label: 'Allerte',
					links: [{ name: 'Meteo Trentino', url: 'https://www.meteotrentino.it/' }]
				},
				{
					label: 'Radar precipitazioni',
					links: [{ name: 'Meteo Trentino', url: 'https://www.meteotrentino.it/dati/radar/' }]
				},
				{
					label: 'Mappa precipitazioni previste',
					links: [
						{
							name: 'MeteoSvizzera ICON-CH1',
							url: 'https://www.meteosvizzera.admin.ch/tempo/sistemi-di-allerta-e-previsione/sistema-di-previsione-numerica-icon.html'
						}
					],
					isCreativeCommons: true
				},
				{
					label: 'Satellite',
					links: [
						{
							name: `Dati EUMETSAT Meteosat ${new Date().getFullYear()}`,
							url: 'https://www.eumetsat.int'
						}
					],
					isCreativeCommons: true
				}
			]
		},
		{
			title: 'Mappe',
			sources: [
				{
					label: 'Mappa di base',
					links: [
						{ name: 'OpenFreeMap', url: 'https://openfreemap.org' },
						{ name: 'OpenMapTiles', url: 'https://www.openmaptiles.org/' },
						{ name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' }
					]
				},
				{
					label: 'Confini del Trentino',
					links: [{ name: 'ISTAT', url: 'https://www.istat.it/note-legali/' }],
					note: 'Dati modificati (confini semplificati per alleggerire la mappa)',
					isCreativeCommons: true
				},
				{
					label: 'Rilievo',
					links: [
						{
							name: 'Copernicus EU-DEM',
							url: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'
						}
					],
					note: "Prodotto con dati Copernicus finanziati dall'Unione Europea"
				}
			]
		}
	];
</script>

<svelte:head>
	<title>Fonti dei dati | {SITE_NAME}</title>
	<link rel="canonical" href="{SITE_URL}/fonti" />
	<meta name="description" content="Fonti dei dati meteo e delle mappe di {SITE_NAME}." />
</svelte:head>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<div class="mx-auto max-w-[1248px] px-3 pt-5 pb-8 md:px-6 md:pt-9">
	<header class="px-1 md:px-0">
		<HomeLink />
		<h1 class="text-[34px] leading-[1.1] font-semibold tracking-tight md:text-[46px]">
			Fonti dei dati
		</h1>
	</header>

	<main class="mt-5 grid items-start gap-8 md:mt-8 lg:grid-cols-2 lg:gap-5">
		{#each groups as { title, sources } (title)}
			<section>
				<h2
					class="px-2 text-[22px] leading-tight font-semibold tracking-tight md:px-0 md:text-[26px]"
				>
					{title}
				</h2>
				<dl
					class="mt-3.5 divide-y divide-hairline rounded-[14px] bg-surface px-4 leading-normal md:px-7"
				>
					{#each sources as { label, links, note, isCreativeCommons } (label)}
						<div class="py-3.5 md:flex md:gap-5">
							<dt class="shrink-0 text-muted md:w-48">{label}</dt>
							<dd class="text-pretty">
								{#each links as { name, url }, index (url)}
									{index > 0 ? ', ' : ''}<a
										href={url}
										class="font-semibold underline underline-offset-2 hover:text-rain">{name}</a
									>
								{/each}
								{#if note}
									<span class="block text-[15px] text-muted">{note}</span>
								{/if}
								{#if isCreativeCommons}
									<a
										href="https://creativecommons.org/licenses/by/4.0/deed.it"
										class="block w-fit text-[15px] text-muted hover:text-rain">CC BY 4.0</a
									>
								{/if}
							</dd>
						</div>
					{/each}
				</dl>
			</section>
		{/each}
	</main>

	<PageFooter />
</div>
