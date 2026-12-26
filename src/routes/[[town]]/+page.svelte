<script lang="ts">
	import { afterNavigate, invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import DayDetail from '../day-detail.svelte';
	import RadarSection from '../radar-section.svelte';
	import SeoHead from '../seo-head.svelte';
	import ThemeSwitch from '../theme-switch.svelte';
	import TownSearch from '../town-search.svelte';
	import WeekChart from '../week-chart.svelte';
	import { addRecentTown } from '$lib/recent-towns';

	let { data } = $props();
	let { town, towns, icons, days, showSunshine } = $derived(data);

	let selectedDayIndex = $state(0);

	afterNavigate(() => addRecentTown(town));

	onMount(() => {
		const refresh = () => void invalidateAll();
		const interval = window.setInterval(refresh, 15 * 60 * 1000);
		window.addEventListener('focus', refresh);

		return () => {
			window.clearInterval(interval);
			window.removeEventListener('focus', refresh);
		};
	});
</script>

<SeoHead {town} />

<div class="mx-auto max-w-[1248px] px-3 pt-5 pb-8 md:px-6 md:pt-9">
	<header class="flex items-center justify-between gap-5 px-1 md:px-0">
		<div class="flex flex-wrap items-baseline gap-x-2.5 md:gap-x-3.5">
			<h1 class="text-[34px] leading-[1.1] font-semibold tracking-tight md:text-[46px]">
				{town.name}
			</h1>
			<span class="text-[17px] text-muted md:text-xl">{town.elevation} m</span>
		</div>
		<TownSearch {town} {towns} />
	</header>

	<main>
		<div class="mt-5 md:mt-8">
			<WeekChart {days} {icons} {showSunshine} bind:selectedDayIndex />
			<DayDetail {days} {icons} {selectedDayIndex} />
		</div>

		<RadarSection {town} />

		<section class="mt-8 flex flex-wrap items-start gap-5 px-2 md:mt-10 md:px-0">
			<div class="flex-[1_1_300px]">
				<h2 class="text-[22px] leading-tight font-semibold tracking-tight md:text-[26px]">
					Previsione precipitazioni
				</h2>
				<p class="mt-3 max-w-[46ch] text-[15px] text-muted">
					I dati meteo sono forniti dalla provincia autonoma di Trento nell'ambito del
					<a
						href="https://www.meteotrentino.it/contatti-e-informazioni/bprevisioni-euregio/"
						class="text-ink underline">progetto Euregio TINIA</a
					>.
				</p>
			</div>
			<iframe
				src="https://meteo.report/model_widget/?mode=l"
				title="Previsione precipitazioni"
				class="mx-auto h-[560px] w-[350px] max-w-full rounded-[14px] scheme-light dark:brightness-80"
			></iframe>
		</section>
	</main>
</div>

<ThemeSwitch />
