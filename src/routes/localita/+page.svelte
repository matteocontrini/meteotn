<script lang="ts">
	import { resolve } from '$app/paths';
	import { formatDate, formatTemperature, getDayIconUrl } from '#lib/forecast.ts';
	import { startRefresh } from '#lib/refresh.ts';
	import { SITE_NAME, SITE_URL } from '#lib/site.ts';
	import { onMount } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import HomeLink from '../home-link.svelte';
	import PageFooter from '../page-footer.svelte';
	import TownSearch from '../town-search.svelte';

	const TITLE = 'Meteo Trentino per località e valle';
	const DESCRIPTION =
		'Previsioni meteo di oggi per tutte le località del Trentino: Val di Fassa, Val di Fiemme, Val di Sole, Val di Non e altre.';
	const URL = `${SITE_URL}/localita`;

	let { data } = $props();
	let { towns, icons, date, valleys } = $derived(data);

	/** Valleys that are open on phones. Larger screens show all of them */
	const openValleys = new SvelteSet<string>();

	onMount(startRefresh);

	function toggle(slug: string) {
		if (!openValleys.delete(slug)) openValleys.add(slug);
	}
</script>

<svelte:head>
	<title>{TITLE}</title>
	<link rel="canonical" href={URL} />
	<meta name="description" content={DESCRIPTION} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="it_IT" />
	<meta property="og:url" content={URL} />
	<meta property="og:title" content={TITLE} />
	<meta property="og:description" content={DESCRIPTION} />
	<meta property="og:image" content="{SITE_URL}/og-image.png" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="mx-auto max-w-[1248px] px-3 pt-5 pb-8 md:px-6 md:pt-9">
	<header class="flex items-center justify-between gap-5 px-1 md:px-0">
		<div>
			<HomeLink />
			<h1 class="text-[34px] leading-[1.1] font-semibold tracking-tight md:text-[46px]">
				Località del Trentino
			</h1>
		</div>
		<TownSearch {towns} />
	</header>

	{#if date}
		<p class="mt-2.5 px-1 text-[17px] leading-normal text-pretty md:mt-3 md:px-0 md:text-lg">
			Con le previsioni di oggi, {formatDate(date, { day: 'numeric', month: 'long' })}.
		</p>
	{/if}

	<main>
		<nav aria-label="Valli" class="mt-6 hidden flex-wrap gap-2.5 md:flex">
			{#each valleys as { name, slug } (slug)}
				<a
					href="#{slug}"
					class="flex min-h-11 items-center rounded-[10px] bg-rain/10 px-3.5 font-semibold whitespace-nowrap hover:bg-rain/18 dark:bg-raised dark:hover:bg-rain/30"
				>
					{name}
				</a>
			{/each}
		</nav>

		<!-- Don't preload on hover, because each preload fetches a forecast -->
		<div
			data-sveltekit-preload-data="tap"
			class="mt-5 divide-y divide-hairline overflow-hidden rounded-[14px] bg-surface md:mt-8 md:columns-2 md:gap-5 md:divide-y-0 md:overflow-visible md:rounded-none md:bg-transparent lg:columns-3"
		>
			{#each valleys as { name, slug, towns } (slug)}
				{const isOpen = $derived(openValleys.has(slug))}
				<section id={slug} class="scroll-mt-5 break-inside-avoid md:pb-8">
					<div
						class="relative flex min-h-14 items-center justify-between gap-3 px-4 md:block md:min-h-0 md:px-0"
					>
						<h2
							id="{slug}-title"
							class="text-lg leading-tight font-semibold md:text-[26px] md:tracking-tight"
						>
							{name}
						</h2>
						<svg
							aria-hidden="true"
							viewBox="0 0 16 16"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							class={['size-4 shrink-0 md:hidden', { 'rotate-180': isOpen }]}
						>
							<path d="m3.5 6 4.5 4.5L12.5 6" />
						</svg>
						<button
							type="button"
							aria-labelledby="{slug}-title"
							aria-expanded={isOpen}
							aria-controls="{slug}-towns"
							onclick={() => toggle(slug)}
							class="absolute inset-0 cursor-pointer md:hidden"
						></button>
					</div>
					<ul
						id="{slug}-towns"
						class={[
							'divide-y divide-hairline border-t border-hairline md:mt-3 md:block md:overflow-hidden md:rounded-[14px] md:border-t-0 md:bg-surface',
							{ hidden: !isOpen }
						]}
					>
						{#each towns as { slug, name, elevation, forecast } (slug)}
							<li>
								<a
									href={resolve('/[town]', { town: slug })}
									class="flex min-h-12 items-center justify-between gap-3 px-4 py-0.5 leading-snug hover:bg-rain/7 md:min-h-11"
								>
									<span>
										<span class="font-semibold">{name}</span>
										<span class="text-[15px] whitespace-nowrap text-muted">{elevation} m</span>
									</span>
									{#if forecast}
										<span class="flex shrink-0 items-center gap-1 text-right">
											<img
												src={getDayIconUrl(icons, forecast.skyCondition)}
												alt={icons[forecast.skyCondition].name}
												class="size-7"
											/>
											<span class="w-[34px] font-bold">
												{formatTemperature(forecast.temperatureMaximum)}
											</span>
											<span class="w-[34px] text-muted">
												{formatTemperature(forecast.temperatureMinimum)}
											</span>
										</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>
	</main>

	<PageFooter />
</div>
