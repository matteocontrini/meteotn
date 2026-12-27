<script lang="ts">
	import { afterNavigate, replaceState } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { getDateKey } from '$lib/forecast';
	import { addRecentTown } from '$lib/recent-towns';
	import { startRefresh } from '$lib/refresh';
	import { DAY_PARAMETER } from '$lib/town-path';
	import { SITE_NAME } from '$lib/site';
	import { onMount, tick, untrack } from 'svelte';
	import DayDetail from '../day-detail.svelte';
	import PageFooter from '../page-footer.svelte';
	import MapSection from '../map-section.svelte';
	import SeoHead from '../seo-head.svelte';
	import TownSearch from '../town-search.svelte';
	import WeekChart from '../week-chart.svelte';

	let { data } = $props();
	let { town, towns, icons, days, showSunshine } = $derived(data);

	let selectedDayIndex = $state(untrack(getInitialDayIndex));

	afterNavigate(async () => {
		addRecentTown(town.slug);

		if (page.url.searchParams.has(DAY_PARAMETER)) {
			// The router is not ready yet when this is the first page
			await tick();
			// Remove the day, because the URL doesn't follow the selected day
			replaceState(resolve('/[town]', { town: town.slug }), page.state);
		}
	});

	onMount(startRefresh);

	/** Find the day in the URL. The homepage links to a day of the forecast. */
	function getInitialDayIndex(): number {
		const date = page.url.searchParams.get(DAY_PARAMETER);
		return Math.max(
			0,
			days.findIndex((day) => getDateKey(day.date) === date)
		);
	}
</script>

<SeoHead {town} />

<div class="mx-auto max-w-[1248px] px-3 pt-5 pb-8 md:px-6 md:pt-9">
	<header class="flex items-center justify-between gap-5 px-1 md:px-0">
		<div>
			<a
				href={resolve('/')}
				class="-mt-2 flex min-h-9 w-fit items-center gap-1.5 text-[15px] font-semibold text-muted hover:text-rain md:text-base"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 16 16"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="size-4 shrink-0"
				>
					<path d="M13 8H3m4.5-4.5L3 8l4.5 4.5" />
				</svg>
				{SITE_NAME}
			</a>
			<div class="flex flex-wrap items-baseline gap-x-2.5 md:gap-x-3.5">
				<h1 class="text-[34px] leading-[1.1] font-semibold tracking-tight md:text-[46px]">
					{town.name}
				</h1>
				<span class="text-[17px] text-muted md:text-xl">{town.elevation} m</span>
			</div>
		</div>
		<TownSearch {town} {towns} />
	</header>

	<main>
		<div class="mt-5 md:mt-8">
			<WeekChart {days} {icons} {showSunshine} bind:selectedDayIndex />
			<DayDetail {days} {icons} {selectedDayIndex} />
		</div>

		<div class="mt-8 grid gap-8 md:mt-10 lg:grid-cols-2 lg:gap-5">
			<MapSection title="Radar" {town} load={() => import('../radar-map.svelte')} />
			<MapSection title="Satellite" {town} load={() => import('../satellite-map.svelte')} />
		</div>

		<section class="mt-8 flex flex-wrap items-start gap-5 px-2 md:mt-10 md:px-0">
			<h2
				class="flex-[1_1_300px] text-[22px] leading-tight font-semibold tracking-tight md:text-[26px]"
			>
				Previsione precipitazioni
			</h2>
			<iframe
				src="https://meteo.report/model_widget/?mode=l"
				title="Previsione precipitazioni"
				class="mx-auto h-[560px] w-[350px] max-w-full rounded-[14px] scheme-light dark:brightness-80"
			></iframe>
		</section>
	</main>

	<PageFooter />
</div>
