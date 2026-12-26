<script lang="ts">
	import type { DayData, HourlyForecast, IconMappings } from '$lib/api';
	import {
		formatDate,
		formatHour,
		formatNumber,
		formatTemperature,
		getChartAxes,
		getGustLevel,
		getHourIconUrl,
		getRainDrops,
		isCurrentTimeSlot,
		isToday,
		SLOT_HOURS
	} from '$lib/forecast';
	import { curveMonotoneX, line } from 'd3-shape';
	import DropIcon from './drop-icon.svelte';

	interface Props {
		days: DayData[];
		icons: IconMappings;
		selectedDayIndex: number;
	}

	type Cell = {
		text: string | number;
		background?: string;
		color?: string;
		arrowRotation?: number;
	};

	let { days, icons, selectedDayIndex }: Props = $props();

	const CALM_GUST_BACKGROUND = 'var(--color-gust)';
	const EMPTY = '–';
	const MAX_RAIN_BAR_HEIGHT = 60;
	const LABEL_COLUMN_WIDTH = 18;

	let day = $derived(days[selectedDayIndex]);
	let hours = $derived(day.hourlyForecasts);
	let currentIndex = $derived(hours.findIndex((hour) => isCurrentTimeSlot(hour.time)));
	let tableColumnWidth = $derived((100 - LABEL_COLUMN_WIDTH) / hours.length);
	let maxRain = $derived(getChartAxes(days).maxRain);
	// Use the rain of the whole week, so that the height doesn't change between days
	let highestRainBar = $derived(
		Math.max(
			...days.flatMap((day) => day.hourlyForecasts.map((hour) => rainBarHeight(hour.rainFall)))
		)
	);
	// Use the temperatures of the whole week, so that days can be compared
	let temperatures = $derived(
		days.flatMap(({ hourlyForecasts }) => hourlyForecasts.map((hour) => hour.temperature))
	);
	let minTemperature = $derived(Math.min(...temperatures) - 1.5);
	let maxTemperature = $derived(Math.max(...temperatures) + 1.5);
	let title = $derived(
		isToday(day.date)
			? `Oggi, ${formatDate(day.date, { day: 'numeric', month: 'long' })}`
			: capitalize(formatDate(day.date, { weekday: 'long', day: 'numeric', month: 'long' }))
	);
	let temperatureLine = $derived(
		line<HourlyForecast>()
			.x((_, index) => slotCenter(index))
			.y((hour) => temperatureY(hour.temperature))
			.curve(curveMonotoneX)(hours) ?? ''
	);

	const rows: {
		label: string;
		phoneLabel?: string;
		getCell: (hour: HourlyForecast) => Cell;
	}[] = [
		{
			label: 'Probabilità',
			phoneLabel: 'Probabilità di pioggia',
			getCell: ({ rainProbability }) =>
				rainProbability > 0
					? {
							text: `${rainProbability}%`,
							background: mixWithSurface('--color-rain', 8 + rainProbability * 0.52)
						}
					: { text: EMPTY }
		},
		{
			label: 'Sole (ore)',
			getCell: ({ sunshineDuration }) =>
				sunshineDuration > 0
					? {
							text: formatNumber(sunshineDuration),
							background: mixWithSurface(
								'--color-sunshine-cell',
								18 + 82 * Math.min(1, sunshineDuration / SLOT_HOURS)
							)
						}
					: { text: EMPTY }
		},
		{
			label: 'Vento (km/h)',
			getCell: ({ windSpeed, windDirection }) => ({
				text: Math.round(windSpeed),
				arrowRotation: windSpeed > 0 ? windDirection + 180 : undefined
			})
		},
		{
			label: 'Raffiche (km/h)',
			getCell: ({ windGust }) => ({
				text: Math.round(windGust),
				...(getGustLevel(windGust) ?? { background: CALM_GUST_BACKGROUND })
			})
		},
		{
			label: 'Zero termico (m)',
			getCell: ({ freezingLevel }) => ({ text: Math.round(freezingLevel) })
		},
		{
			label: 'Quota neve (m)',
			getCell: ({ rainFall, snowLevel }) => ({
				text: rainFall > 0 ? Math.round(snowLevel) : EMPTY
			})
		}
	];

	function capitalize(text: string): string {
		return text.charAt(0).toUpperCase() + text.slice(1);
	}

	function slotCenter(index: number): number {
		return ((index + 0.5) / hours.length) * 100;
	}

	/** Classes for the divider on the left of a column, except at the edges of the current hour */
	function getDividerClass(index: number): string | undefined {
		if (currentIndex >= 0 && (index === currentIndex || index === currentIndex + 1)) {
			return undefined;
		}
		return index === 0
			? 'md:border-l md:border-hairline'
			: 'border-l border-ink/14 md:border-hairline';
	}

	/** Mix with an opaque color, so that the current hour doesn't show through */
	function mixWithSurface(color: string, percentage: number): string {
		return `color-mix(in srgb, var(${color}) ${percentage}%, var(--color-surface))`;
	}

	function rainBarHeight(millimeters: number): number {
		return millimeters > 0 ? Math.max(3, (millimeters / maxRain) * MAX_RAIN_BAR_HEIGHT) : 0;
	}

	function temperatureY(temperature: number): number {
		return ((maxTemperature - temperature) / (maxTemperature - minTemperature)) * 100;
	}
</script>

{#snippet hourLabel(hour: HourlyForecast, index: number)}
	<span class="relative md:leading-[22px]">
		{#if index === currentIndex}
			<!-- Place the label above the hours without taking space, so that other days have the same layout -->
			<span
				class="absolute bottom-full left-1/2 -translate-x-1/2 text-[13px] leading-4 md:text-sm md:leading-[18px]"
			>
				ora
			</span>
		{/if}
		{formatHour(hour.time)}
	</span>
{/snippet}

{#snippet hourIcon(hour: HourlyForecast, className: string)}
	<img src={getHourIconUrl(icons, hour)} alt={icons[hour.skyCondition].name} class={className} />
{/snippet}

{#snippet cellText(cell: Cell)}
	{#if cell.arrowRotation !== undefined}
		<svg
			aria-hidden="true"
			viewBox="0 0 11 11"
			fill="none"
			stroke="currentColor"
			stroke-width="1.6"
			stroke-linecap="round"
			stroke-linejoin="round"
			class="w-[11px] shrink-0"
			style:transform={`rotate(${cell.arrowRotation}deg)`}
		>
			<path d="M5.5 10V1M2 4.5 5.5 1 9 4.5" />
		</svg>
	{/if}
	{cell.text}
{/snippet}

{#snippet phoneRowLabel(label: string)}
	<p class="border-t border-row-line px-3.5 pt-[5px] pb-0.5 text-sm leading-tight text-muted">
		{label}
	</p>
{/snippet}

<section class="rounded-[14px] bg-surface pt-[18px] pb-2.5 md:px-6 md:pt-6 md:pb-5">
	<div class="px-3.5 md:flex md:items-baseline md:gap-3.5 md:px-0">
		<h2 class="text-[21px] leading-tight font-semibold tracking-tight md:text-[26px]">{title}</h2>
		<p class="text-muted md:text-lg">{icons[day.dailyForecast.skyCondition].name}</p>
	</div>

	<!-- Phone: hours on top, then one block per row -->
	<div class="relative isolate mt-5 tabular-nums md:hidden">
		{#if currentIndex >= 0}
			<div
				class="absolute -top-4 bottom-0 -z-10 rounded-lg bg-current-hour"
				style:left={`${(currentIndex / hours.length) * 100}%`}
				style:width={`${100 / hours.length}%`}
			></div>
		{/if}

		<div class="flex">
			{#each hours as hour, index (hour.time)}
				<div
					class="flex min-w-0 flex-1 flex-col items-center pt-1 pb-1.5 text-[13px] leading-tight font-semibold min-[380px]:text-sm"
				>
					{@render hourLabel(hour, index)}
					{@render hourIcon(hour, 'mt-0.5 size-9')}
				</div>
			{/each}
		</div>

		{@render phoneRowLabel('Temperatura (°C)')}
		<div class="relative flex h-[136px]">
			{#each hours as hour, index (hour.time)}
				<div class={['flex-1', getDividerClass(index)]}></div>
			{/each}
			<!-- Leave space above for the label of the highest temperature -->
			<div class="absolute inset-x-0 top-6 bottom-0">
				<svg
					aria-hidden="true"
					viewBox="0 0 100 100"
					preserveAspectRatio="none"
					class="absolute inset-0 size-full overflow-visible"
				>
					<path
						d={temperatureLine}
						fill="none"
						stroke-width="3"
						stroke-linecap="round"
						stroke-linejoin="round"
						vector-effect="non-scaling-stroke"
						class="stroke-temperature"
					/>
				</svg>
				{#each hours as hour, index (hour.time)}
					<div
						class="absolute"
						style:left={`${slotCenter(index)}%`}
						style:top={`${temperatureY(hour.temperature)}%`}
					>
						<span
							class="absolute bottom-2 -translate-x-1/2 text-lg leading-tight font-semibold proportional-nums"
						>
							{formatTemperature(hour.temperature)}
						</span>
						<span
							class="absolute size-2 -translate-1/2 rounded-full bg-temperature ring-2 ring-surface"
						></span>
					</div>
				{/each}
			</div>
		</div>

		{@render phoneRowLabel('Pioggia (mm)')}
		<div class="flex" style:height={`${Math.max(30, highestRainBar + 26)}px`}>
			{#each hours as hour, index (hour.time)}
				<div
					class={['flex min-w-0 flex-1 flex-col items-center justify-end', getDividerClass(index)]}
				>
					{#if hour.rainFall > 0}
						<span class="text-sm leading-tight font-semibold">{formatNumber(hour.rainFall)}</span>
						<span class="w-6 rounded-t bg-rain" style:height={`${rainBarHeight(hour.rainFall)}px`}
						></span>
					{:else}
						<span class="text-[15px] leading-[30px]">{EMPTY}</span>
					{/if}
				</div>
			{/each}
		</div>

		{#each rows as row (row.label)}
			{@render phoneRowLabel(row.phoneLabel ?? row.label)}
			<div class="flex text-[15px]">
				{#each hours as hour, index (hour.time)}
					{@const cell = row.getCell(hour)}
					<div
						class={[
							'flex h-[30px] min-w-0 flex-1 items-center justify-center gap-0.5',
							getDividerClass(index)
						]}
						style:background={cell.background}
						style:color={cell.color}
					>
						{@render cellText(cell)}
					</div>
				{/each}
			</div>
		{/each}
	</div>

	<div class="md:mt-6 md:flex md:flex-wrap md:items-start md:gap-x-9 md:gap-y-6">
		<div class="relative hidden flex-[1_1_640px] md:block">
			{#if currentIndex >= 0}
				<div
					class="absolute -top-[18px] bottom-0 rounded-lg bg-current-hour"
					style:left={`${LABEL_COLUMN_WIDTH + currentIndex * tableColumnWidth}%`}
					style:width={`${tableColumnWidth}%`}
				></div>
			{/if}
			<table class="relative w-full table-fixed tabular-nums">
				<thead>
					<tr class="align-bottom">
						<th
							scope="col"
							class="p-0 text-left font-normal text-muted"
							style:width={`${LABEL_COLUMN_WIDTH}%`}
						>
							<!-- Leave space for the icon below, so that the label is level with the hours -->
							<div class="mb-[46px] leading-[22px]">Ora</div>
						</th>
						{#each hours as hour, index (hour.time)}
							<th scope="col" class={['p-0', getDividerClass(index)]}>
								<div class="flex flex-col items-center pt-[5px] pb-1 font-semibold">
									{@render hourLabel(hour, index)}
									{@render hourIcon(hour, 'size-[42px]')}
								</div>
							</th>
						{/each}
					</tr>
				</thead>
				<tbody class="[&_td]:p-0 [&_td]:text-center">
					<tr class="h-10">
						<th scope="row" class="text-left font-normal text-muted">Temperatura</th>
						{#each hours as hour, index (hour.time)}
							<td class={['text-[21px] font-semibold', getDividerClass(index)]}
								>{formatTemperature(hour.temperature)}</td
							>
						{/each}
					</tr>
					<tr class="h-10">
						<th scope="row" class="text-left font-normal text-muted">Pioggia (mm)</th>
						{#each hours as hour, index (hour.time)}
							<td class={getDividerClass(index)}>
								{#if hour.rainFall > 0}
									{@const drops = getRainDrops(hour.rainFall)}
									<div class="flex justify-center gap-px">
										{#each { length: 4 }, drop}
											<DropIcon class={['w-3', drop < drops ? 'text-rain' : 'text-drop-empty']} />
										{/each}
									</div>
									<div class="mt-px text-sm leading-[15px]">{formatNumber(hour.rainFall)}</div>
								{:else}
									{EMPTY}
								{/if}
							</td>
						{/each}
					</tr>
					{#each rows as row (row.label)}
						<tr class="h-10">
							<th scope="row" class="text-left font-normal text-muted">{row.label}</th>
							{#each hours as hour, index (hour.time)}
								{@const cell = row.getCell(hour)}
								<td class={getDividerClass(index)}>
									<div
										class="mx-0.5 flex h-7 items-center justify-center gap-[3px] rounded-[5px]"
										style:background={cell.background}
										style:color={cell.color}
									>
										{@render cellText(cell)}
									</div>
								</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<div class="hidden max-w-[60ch] flex-[1_1_280px] md:block">
			{#if day.bulletin}
				{@render bulletin('text-[17px]')}
			{/if}
		</div>
	</div>
</section>

{#if day.bulletin}
	<section class="px-2 pt-6 md:hidden">
		{@render bulletin('text-[22px]')}
	</section>
{/if}

{#snippet bulletin(headingClass: string)}
	<h3 class={['leading-snug font-semibold', headingClass]}>Bollettino provinciale</h3>
	<p class="mt-2.5 text-[17px] leading-normal text-pretty">{day.bulletin?.content}</p>
	{#if day.bulletin}
		<p class="mt-2.5 text-[15px] text-muted">
			Aggiornato il
			{formatDate(day.bulletin.lastUpdate, { day: 'numeric', month: 'long' })}
			alle {formatHour(day.bulletin.lastUpdate)}
		</p>
	{/if}
{/snippet}
