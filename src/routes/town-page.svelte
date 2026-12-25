<script lang="ts">
	import type { DayData, IconMappings, Town } from '$lib/api';
	import DayDetail from './day-detail.svelte';
	import TownSearch from './town-search.svelte';
	import WeekChart from './week-chart.svelte';

	interface Props {
		town: Town;
		towns: Town[];
		icons: IconMappings;
		days: DayData[];
		showSunshine: boolean;
		selectedDayIndex?: number;
	}

	let { town, towns, icons, days, showSunshine, selectedDayIndex = $bindable(0) }: Props = $props();
</script>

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

		<section class="mt-8 flex flex-wrap items-start gap-5 px-2 md:px-0">
			<div class="flex-[1_1_300px]">
				<h2 class="text-[22px] leading-tight font-semibold tracking-tight md:text-[26px]">
					Radar precipitazioni e previsione
				</h2>
				<p class="mt-3 max-w-[46ch] text-[15px] text-muted">
					I dati meteo sono forniti dalla provincia autonoma di Trento nell'ambito del
					<a
						href="https://www.meteotrentino.it/previsioni/bollettino-euregio/"
						class="text-ink underline">progetto Euregio TINIA</a
					>.
				</p>
			</div>
			<iframe
				src="https://meteo.report/precipitation_widget/?mode=l"
				title="Radar precipitazioni"
				class="mx-auto h-[560px] w-[350px] max-w-full rounded-[14px]"
			></iframe>
			<iframe
				src="https://meteo.report/model_widget/?mode=l"
				title="Previsione precipitazioni"
				class="mx-auto h-[560px] w-[350px] max-w-full rounded-[14px]"
			></iframe>
		</section>
	</main>
</div>
