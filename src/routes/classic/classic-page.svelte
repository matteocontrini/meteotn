<script lang="ts">
	import type { DayData, IconMappings, Town } from '$lib/api';
	import Forecast from './forecast.svelte';
	import TownSearch from './town-search.svelte';

	interface Props {
		town: Town;
		towns: Town[];
		icons: IconMappings;
		days: DayData[];
		selectedDayIndex?: number;
	}

	let { town, towns, icons, days, selectedDayIndex = $bindable(0) }: Props = $props();
	let selectedDay = $derived(days[selectedDayIndex]);
</script>

<div class="container">
	<div class="mt-10 grid items-start px-4 md:grid-cols-2 md:gap-4 md:px-0">
		<!-- Left column: Town name and altitude -->
		<div class="flex flex-wrap items-baseline justify-center gap-4 md:flex-col">
			<h1 class="text-center text-5xl leading-[1.1] font-light md:text-left">
				{town.name}
			</h1>

			<span class="text-lg text-slate-500">
				{town.elevation} m
			</span>
		</div>

		<!-- Right column: Search and recent towns -->
		<TownSearch {towns} />
	</div>

	<Forecast {icons} {days} bind:selectedDayIndex />

	{#if selectedDay.bulletin}
		<div class="mt-5 rounded-xl bg-slate-50 px-6 py-5">
			<h2 class="text-lg font-medium">
				Bollettino meteorologico - {new Intl.DateTimeFormat('it-IT', {
					day: '2-digit',
					month: 'long',
					year: 'numeric',
					timeZone: 'Europe/Rome'
				}).format(selectedDay.bulletin.start)}
			</h2>

			<p class="mt-3">
				{selectedDay.bulletin.content}
			</p>

			<p class="mt-3 text-xs text-slate-500">
				Il bollettino è scritto da un meteorologo e vale per l'intera provincia.
			</p>

			<p class="text-xs text-slate-500">
				Ultimo aggiornamento: {new Intl.DateTimeFormat('it-IT', {
					day: '2-digit',
					month: 'long',
					hour: '2-digit',
					minute: '2-digit',
					timeZone: 'Europe/Rome'
				}).format(selectedDay.bulletin.lastUpdate)}.
			</p>
		</div>
	{/if}

	<div class="mt-8 flex flex-wrap justify-center gap-6 rounded-xl bg-slate-50 px-6 py-5">
		<iframe
			src="https://meteo.report/precipitation_widget/?mode=l"
			width="350"
			height="560"
			frameborder="0"
			title="Radar precipitazioni"
		>
		</iframe>

		<iframe
			src="https://meteo.report/model_widget/?mode=l"
			width="350"
			height="560"
			frameborder="0"
			title="Previsione precipitazioni"
		>
		</iframe>
	</div>

	<div>
		<p class="my-12 text-center text-sm text-slate-500">
			I dati meteo sono forniti dalla provincia autonoma di Trento nell'ambito del
			<a href="https://www.meteotrentino.it/previsioni/bollettino-euregio/" class="underline"
				>progetto Euregio TINIA</a
			>.
		</p>
	</div>
</div>
