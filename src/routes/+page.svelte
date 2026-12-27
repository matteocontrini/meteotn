<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { addRecentTown, importStoredTowns } from '$lib/recent-towns';
	import { startRefresh } from '$lib/refresh';
	import { SITE_NAME } from '$lib/site';
	import { onMount } from 'svelte';
	import AlertBanner from './alert-banner.svelte';
	import AlertStatus from './alert-status.svelte';
	import MapSection from './map-section.svelte';
	import PageFooter from './page-footer.svelte';
	import ProvinceForecast from './province-forecast.svelte';
	import RecentTowns from './recent-towns.svelte';
	import SeoHead from './seo-head.svelte';
	import TownSearch from './town-search.svelte';
	import TownStrip from './town-strip.svelte';

	let { data } = $props();
	let { town, towns, icons, days, measurement, alerts, provinceDays, recentTowns } = $derived(data);

	/** Number of town changes that are still loading, because the user can click again before the end */
	let pendingChanges = $state(0);

	onMount(() => {
		if (importStoredTowns().length > 0) void invalidateAll();
		return startRefresh();
	});

	/** Show the town in the strip, which has the forecast of the most recent town */
	async function selectTown(slug: string) {
		addRecentTown(slug);
		pendingChanges += 1;
		try {
			await invalidateAll();
		} finally {
			pendingChanges -= 1;
		}
	}
</script>

<SeoHead />

<div class="mx-auto max-w-[1248px] px-3 pt-5 pb-8 md:px-6 md:pt-9">
	<header class="flex items-center justify-between gap-5 px-1 md:px-0">
		<h1 class="text-[26px] leading-[1.1] font-semibold tracking-tight md:text-[34px]">
			{SITE_NAME}
		</h1>
		<TownSearch {town} {towns} />
	</header>

	<main>
		<div class="mt-5 flex flex-col gap-3.5 md:mt-10 md:gap-3">
			{#if alerts?.length}
				<AlertBanner {alerts} />
			{/if}
			<TownStrip {town} {days} {icons} {measurement} isLoading={pendingChanges > 0} />
			{#if recentTowns.length > 0 || !alerts?.length}
				<div class="flex flex-col gap-3.5 md:flex-row md:items-start md:justify-between md:gap-5">
					{#if recentTowns.length > 0}
						<RecentTowns towns={recentTowns} {icons} onselect={selectTown} />
					{/if}
					{#if !alerts?.length}
						<div class="md:ml-auto">
							<AlertStatus isAvailable={alerts !== null} />
						</div>
					{/if}
				</div>
			{/if}
		</div>

		<div class="mt-7 md:mt-10">
			<ProvinceForecast {days} {provinceDays} {icons} />
		</div>

		<div class="mt-8 grid gap-8 md:mt-10 lg:grid-cols-2 lg:gap-5">
			<MapSection title="Radar" {town} load={() => import('./radar-map.svelte')} />
			<MapSection title="Satellite" {town} load={() => import('./satellite-map.svelte')} />
		</div>
	</main>

	<PageFooter />
</div>
