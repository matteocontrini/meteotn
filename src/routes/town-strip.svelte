<script lang="ts">
	import { resolve } from '$app/paths';
	import type { DayData, IconMappings, Town } from '#lib/types.ts';
	import {
		formatDate,
		formatHour,
		formatMeasuredTemperature,
		formatNumber,
		formatTemperature,
		getDayIconUrl,
		getLocalHour,
		isToday,
		SLOT_HOURS
	} from '#lib/forecast.ts';
	import type { Measurement } from '#lib/server/stations.ts';
	import { getTownRoute } from '#lib/town-path.ts';
	import { curveMonotoneX, line } from 'd3-shape';
	import ArrowIcon from './arrow-icon.svelte';
	import LoadingLabel from './loading-label.svelte';

	interface Props {
		town: Town;
		days: DayData[];
		icons: IconMappings;
		measurement: Measurement | null;
		/** True while the forecast of another town loads */
		isLoading: boolean;
	}

	let { town, days, icons, measurement, isLoading }: Props = $props();

	/** Vertical area of the temperature line, in percent. The rain bars are below. */
	const LINE_TOP = 6;
	const LINE_HEIGHT = 46;
	const RAIN_HEIGHT = 44;
	/** Rain in 3 hours that fills the chart, unless there is more */
	const MIN_RAIN_SCALE = 6;

	// Place slots by local hour, so that all days have the same width when the clock changes
	let slots = $derived(
		days.flatMap((day, dayIndex) =>
			day.hourlyForecasts.map((forecast) => ({
				forecast,
				position: dayIndex * 24 + getLocalHour(forecast.time)
			}))
		)
	);
	let totalHours = $derived(days.length * 24);
	let temperatures = $derived(slots.map((slot) => slot.forecast.temperature));
	let minTemperature = $derived(Math.min(...temperatures));
	let temperatureRange = $derived(Math.max(1, Math.max(...temperatures) - minTemperature));
	let maxRain = $derived(Math.max(MIN_RAIN_SCALE, ...slots.map((slot) => slot.forecast.rainFall)));
	let temperatureLine = $derived(
		line<(typeof slots)[number]>()
			.x((slot) => (slot.position / totalHours) * 100)
			.y(
				({ forecast }) =>
					LINE_TOP + (1 - (forecast.temperature - minTemperature) / temperatureRange) * LINE_HEIGHT
			)
			.curve(curveMonotoneX)(slots) ?? ''
	);
	// Wait like the loading label, so that a fast change doesn't flash
	let fade = $derived(isLoading && 'opacity-40 transition-opacity delay-200');
	let columns = $derived(`repeat(${days.length}, minmax(0, 1fr))`);
</script>

{#snippet fullForecast(className: string)}
	<a
		href={resolve('/[town]', { town: town.slug })}
		class={[
			'min-h-12 shrink-0 items-center justify-center gap-2.5 rounded-[10px] bg-ink px-5 font-semibold whitespace-nowrap text-on-ink hover:bg-ink/85',
			className
		]}
	>
		Previsione completa
		<ArrowIcon />
	</a>
{/snippet}

<section aria-label={town.name} class="overflow-hidden rounded-[14px] bg-surface">
	<div class="flex items-center justify-between gap-8 px-4 py-3.5 md:py-[18px] md:pr-6 md:pl-7">
		<!-- Two rows on phones, two columns on larger screens -->
		<div
			class={[
				'min-w-0 flex-1 md:grid md:justify-start md:gap-x-10',
				{ 'md:grid-cols-[auto_auto]': measurement }
			]}
		>
			<div class="flex items-baseline justify-between gap-4 md:contents">
				<h2
					class="min-w-0 text-[30px] leading-[1.1] font-semibold tracking-tight text-balance min-[380px]:text-4xl lg:text-[46px]"
				>
					{town.name}
				</h2>
				{#if measurement}
					<p
						class={[
							'shrink-0 text-[30px] leading-[1.1] font-semibold tracking-tight tabular-nums min-[380px]:text-4xl lg:text-[46px]',
							fade
						]}
					>
						<span class="sr-only">Temperatura attuale:</span>
						{formatMeasuredTemperature(measurement.temperature)}
					</p>
				{/if}
			</div>
			<div
				class="mt-0.5 flex justify-between gap-4 text-[15px] text-muted md:contents md:text-base"
			>
				<p class="shrink-0">{town.elevation} m</p>
				{#if measurement}
					<p class={['text-right md:text-left', fade]}>
						{measurement.station ? `${measurement.station}, alle` : 'alle'}
						{formatHour(measurement.time)}
					</p>
				{/if}
			</div>
		</div>
		{@render fullForecast('hidden md:flex')}
	</div>

	<div class="relative border-t border-hairline">
		<!-- Don't preload on hover, because each preload fetches a forecast -->
		<div
			role="group"
			aria-label="Previsioni per i prossimi giorni"
			data-sveltekit-preload-data="tap"
			class={['relative grid', fade]}
			style:grid-template-columns={columns}
		>
			{#each days as day, index (day.date)}
				{const { skyCondition, temperatureMaximum, temperatureMinimum, rainFall } = $derived(
					day.dailyForecast
				)}
				<a
					href={resolve(getTownRoute(day.date), { town: town.slug })}
					class={[
						'flex flex-col items-center whitespace-nowrap hover:bg-rain/7',
						{ 'border-l border-day-line': index > 0 }
					]}
				>
					<span
						class="mt-2 text-[13px] leading-tight font-semibold min-[380px]:text-sm md:mt-3.5 lg:text-[17px]"
					>
						{#if isToday(day.date)}
							oggi
						{:else}
							<span class="lg:hidden">
								{formatDate(day.date, { weekday: 'short', day: 'numeric' })}
							</span>
							<span class="hidden lg:inline">
								{formatDate(day.date, { weekday: 'long', day: 'numeric' })}
							</span>
						{/if}
					</span>
					<span class="mt-0.5 flex flex-col items-center lg:mt-1 lg:flex-row lg:gap-2">
						<img
							src={getDayIconUrl(icons, skyCondition)}
							alt={icons[skyCondition].name}
							class="size-9 lg:size-12"
						/>
						<span
							class="flex flex-col items-center text-[17px] leading-tight font-semibold lg:flex-row lg:gap-1.5 lg:text-[22px]"
						>
							{formatTemperature(temperatureMaximum)}
							<span class="font-normal text-muted">{formatTemperature(temperatureMinimum)}</span>
						</span>
					</span>
					<span class="chart-space"></span>
					<span
						class="flex h-8 items-center text-[13px] font-semibold text-rain-label md:h-9 md:text-base"
					>
						{#if rainFall > 0}
							<span class="sr-only">Pioggia:</span>
							{formatNumber(rainFall)} mm
						{/if}
					</span>
				</a>
			{/each}

			<div
				aria-hidden="true"
				class="chart pointer-events-none absolute inset-x-0 bottom-8 border-b border-grid-zero md:bottom-9"
			>
				{#each slots as { forecast, position } (position)}
					{#if forecast.rainFall > 0}
						<div
							class="absolute bottom-0 min-h-[3px] rounded-t-xs border-r border-transparent bg-rain bg-clip-padding md:rounded-t md:border-r-2"
							style:left={`${(position / totalHours) * 100}%`}
							style:width={`${(SLOT_HOURS / totalHours) * 100}%`}
							style:height={`${(forecast.rainFall / maxRain) * RAIN_HEIGHT}%`}
						></div>
					{/if}
				{/each}
				<svg
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					class="absolute inset-0 size-full overflow-visible"
				>
					<path
						d={temperatureLine}
						fill="none"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
						class="stroke-temperature stroke-[2.5] md:stroke-[3.5]"
					/>
				</svg>
			</div>
		</div>
		{#if isLoading}
			<LoadingLabel class="top-1/2 left-1/2 -translate-1/2" />
		{/if}
	</div>

	<div class="border-t border-hairline p-3 md:hidden">
		{@render fullForecast('flex')}
	</div>
</section>

<style>
	.chart,
	.chart-space {
		height: 84px;
	}

	@media (min-width: 48rem) {
		.chart,
		.chart-space {
			height: 112px;
		}
	}
</style>
