<script lang="ts">
	import type { DayData, IconMappings } from '$lib/api';
	import {
		formatDate,
		formatHour,
		formatNumber,
		formatTemperature,
		getChartAxes,
		getDayIconUrl,
		getGustLevel,
		getLocalHour,
		isToday,
		SLOT_HOURS
	} from '$lib/forecast';
	import { curveMonotoneX, line } from 'd3-shape';
	import { untrack } from 'svelte';
	import DropIcon from './drop-icon.svelte';

	interface Props {
		days: DayData[];
		icons: IconMappings;
		showSunshine: boolean;
		selectedDayIndex?: number;
	}

	let { days, icons, showSunshine, selectedDayIndex = $bindable(0) }: Props = $props();

	let plotElement: HTMLDivElement;
	let hoveredIndex = $state<number | null>(null);
	let isPointerNearLine = $state(false);
	// Read the saved choice only once, so that a data refresh can't undo a click
	let isSunshineVisible = $state(untrack(() => showSunshine));

	// Place slots by local hour, so that all days have the same width when the clock changes
	let slots = $derived(
		days.flatMap((day, dayIndex) =>
			day.hourlyForecasts.map((forecast) => ({
				forecast,
				dayIndex,
				position: dayIndex * 24 + getLocalHour(forecast.time)
			}))
		)
	);
	let totalHours = $derived(days.length * 24);
	let axes = $derived(getChartAxes(days));

	let temperatureLine = $derived(
		line<(typeof slots)[number]>()
			.x((slot) => (slot.position / totalHours) * 100)
			.y((slot) => temperatureY(slot.forecast.temperature))
			.curve(curveMonotoneX)(slots) ?? ''
	);
	let gusts = $derived.by(() => {
		const groups: { start: number; end: number; speed: number }[] = [];
		for (const { forecast, position } of slots) {
			if (!getGustLevel(forecast.windGust)) continue;

			const last = groups.at(-1);
			if (last?.end === position) {
				last.end = position + SLOT_HOURS;
				last.speed = Math.max(last.speed, forecast.windGust);
			} else {
				groups.push({ start: position, end: position + SLOT_HOURS, speed: forecast.windGust });
			}
		}
		return groups;
	});
	let nowPosition = $derived.by(() => {
		const todayIndex = days.findIndex((day) => isToday(day.date));
		return todayIndex === -1 ? null : todayIndex * 24 + getLocalHour(new Date());
	});
	let hovered = $derived(hoveredIndex === null ? null : (slots[hoveredIndex] ?? null));

	function left(position: number): string {
		return `${(position / totalHours) * 100}%`;
	}

	function temperatureY(temperature: number): number {
		const { minTemperature, maxTemperature } = axes;
		return ((maxTemperature - temperature) / (maxTemperature - minTemperature)) * 100;
	}

	function rainHeight(millimeters: number): number {
		return (millimeters / axes.maxRain) * 100;
	}

	function sunshineOpacity(hours: number): number {
		return 0.07 + 0.43 * Math.min(1, hours / SLOT_HOURS) ** 1.3;
	}

	function toggleSunshine() {
		isSunshineVisible = !isSunshineVisible;

		const value = isSunshineVisible ? 'visible' : 'hidden';
		document.cookie = `sunshine=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
	}

	// Keep the label away from the temperature line and from the pointer
	function getTemperatureLabelTransform(index: number): string {
		if (isPointerNearLine) return 'translate(-50%, calc(-100% - 26px))';

		const current = slots[index].forecast.temperature;
		const previous = slots[index - 1]?.forecast.temperature ?? -Infinity;
		const next = slots[index + 1]?.forecast.temperature ?? -Infinity;

		if ((current >= previous && current >= next) || index === slots.length - 1) {
			return 'translate(-50%, calc(-100% - 11px))';
		}
		if (current <= previous && current <= next) return 'translate(-50%, 11px)';
		if (next > previous) return 'translate(calc(-100% - 12px), -50%)';
		return 'translate(12px, -50%)';
	}

	function handlePointerMove(event: PointerEvent) {
		if (event.pointerType === 'touch') return;

		const bounds = plotElement.getBoundingClientRect();
		const pointerX = event.clientX - bounds.left;
		const pointerY = event.clientY - bounds.top;
		if (pointerX < 0 || pointerX > bounds.width || pointerY < 0 || pointerY > bounds.height) {
			hoveredIndex = null;
			return;
		}

		const position = (pointerX / bounds.width) * totalHours;
		const index = Math.max(
			0,
			slots.findLastIndex((slot) => slot.position <= position)
		);
		const lineY = (temperatureY(slots[index].forecast.temperature) / 100) * bounds.height;
		isPointerNearLine = Math.abs(pointerY - lineY) < 30;
		hoveredIndex = index;
	}
</script>

<div class="-mt-3.5 mb-1.5 flex justify-end md:-mt-6 md:mb-2">
	<button
		type="button"
		role="switch"
		aria-checked={isSunshineVisible}
		onclick={toggleSunshine}
		class="flex h-11 cursor-pointer items-center gap-2 px-1 text-[15px] md:text-base"
	>
		<svg
			aria-hidden="true"
			viewBox="0 0 20 20"
			stroke-width="2"
			stroke-linecap="round"
			class="size-5 shrink-0 fill-[#fbc700] stroke-[#d9822b]"
		>
			<circle cx="10" cy="10" r="4.5" />
			<path
				d="M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.5 4.5l1 1M14.5 14.5l1 1M15.5 4.5l-1 1M5.5 14.5l-1 1"
			/>
		</svg>
		Soleggiamento
		<span
			aria-hidden="true"
			class={[
				'relative h-5 w-9 rounded-full transition-colors',
				isSunshineVisible ? 'bg-[#d98a00]' : 'bg-[#9fb4c4]'
			]}
		>
			<span
				class={[
					'absolute top-0.5 left-0.5 size-4 rounded-full bg-white transition-transform motion-reduce:transition-none',
					{ 'translate-x-4': isSunshineVisible }
				]}
			></span>
		</span>
	</button>
</div>

<div
	class={['chart relative pr-[22px] pl-7 lg:pr-[60px] lg:pl-12', { 'has-gusts': gusts.length > 0 }]}
>
	<div
		role="group"
		aria-label="Previsioni per i prossimi giorni"
		class="chart-body relative grid"
		style:grid-template-columns={`repeat(${days.length}, minmax(0, 1fr))`}
		onpointermove={handlePointerMove}
		onpointerleave={() => (hoveredIndex = null)}
	>
		{#each days as day, index (day.date)}
			<button
				type="button"
				aria-pressed={index === selectedDayIndex}
				onclick={() => (selectedDayIndex = index)}
				class={[
					'flex cursor-pointer flex-col items-center justify-between rounded-t-[14px] pt-2.5 pb-2 whitespace-nowrap lg:pt-3.5 lg:pb-4',
					{ 'bg-white': index === selectedDayIndex }
				]}
			>
				<span class="flex flex-col items-center gap-0.5 lg:gap-1">
					<span class="text-[13px] leading-tight font-semibold min-[380px]:text-sm lg:text-[17px]">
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
					<span class="flex flex-col items-center gap-0.5 lg:flex-row lg:gap-2">
						<img
							src={getDayIconUrl(icons, day)}
							alt={icons[day.dailyForecast.skyCondition].name}
							class="size-[42px] lg:size-[58px]"
						/>
						<span
							class="flex flex-col items-center text-lg leading-tight font-semibold lg:flex-row lg:gap-1.5 lg:text-[25px]"
						>
							{formatTemperature(day.dailyForecast.temperatureMaximum)}
							<span class="text-base leading-tight font-normal text-muted lg:text-[25px]">
								{formatTemperature(day.dailyForecast.temperatureMinimum)}
							</span>
						</span>
					</span>
				</span>
				{#if day.dailyForecast.rainFall > 0}
					<span class="flex items-center gap-1 leading-6 font-semibold lg:gap-1.5 lg:text-lg">
						<DropIcon class="w-2.5 text-rain lg:w-3" />
						<span class="sr-only">Pioggia:</span>
						{formatNumber(day.dailyForecast.rainFall)}
						<span class="hidden lg:inline">mm</span>
					</span>
				{/if}
			</button>
		{/each}

		<div class="pointer-events-none absolute inset-0" aria-hidden="true">
			{#each days.slice(1) as day, index (day.date)}
				{#if index !== selectedDayIndex && index + 1 !== selectedDayIndex}
					<div
						class="absolute inset-y-0 w-px bg-[#b0c7da]"
						style:left={left((index + 1) * 24)}
					></div>
				{/if}
			{/each}

			<div bind:this={plotElement} class="plot absolute inset-x-0">
				{#if isSunshineVisible}
					{#each slots as { forecast, position } (position)}
						{#if forecast.sunshineDuration > 0}
							<div
								class="absolute inset-y-0 bg-[#ffc800]"
								style:left={left(position)}
								style:width={left(SLOT_HOURS)}
								style:opacity={sunshineOpacity(forecast.sunshineDuration)}
							></div>
						{/if}
					{/each}
				{/if}

				{#each axes.lines as { position, temperature, rain } (position)}
					<div
						class={[
							'absolute inset-x-0 h-px',
							position === 0 ? 'bg-[#6f8a96]' : temperature === 0 ? 'bg-[#a2bcd1]' : 'bg-[#d3e2ef]'
						]}
						style:bottom={`${position * 100}%`}
					></div>
					<span
						class="absolute right-full mr-[5px] translate-y-1/2 text-[13px] leading-none text-muted lg:mr-2.5 lg:text-[15px]"
						style:bottom={`${position * 100}%`}
					>
						{formatTemperature(temperature)}
					</span>
					<span
						class="absolute left-full ml-[5px] translate-y-1/2 text-[13px] leading-none text-rain lg:ml-3 lg:text-[15px]"
						style:bottom={`${position * 100}%`}
					>
						{rain}
					</span>
				{/each}
				<span
					class="absolute top-full right-full mt-2 mr-2.5 hidden text-[13px] text-muted lg:block"
				>
					°C
				</span>
				<span class="absolute top-full left-full mt-8 ml-0.5 text-[13px] text-rain lg:mt-2 lg:ml-3">
					mm<span class="hidden lg:inline">/3h</span>
				</span>

				{#each slots as slot, index (slot.position)}
					{#if slot.forecast.rainFall > 0}
						<div
							class={[
								'absolute bottom-0 rounded-t-xs border-r border-transparent bg-clip-padding lg:rounded-t lg:border-r-2',
								index === hoveredIndex ? 'bg-rain-dark' : 'bg-rain'
							]}
							style:left={left(slot.position)}
							style:width={left(SLOT_HOURS)}
							style:height={`${rainHeight(slot.forecast.rainFall)}%`}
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
						class="stroke-temperature stroke-3 lg:stroke-4"
					/>
				</svg>

				{#each gusts as { start, end, speed } (start)}
					{@const level = getGustLevel(speed)}
					<span
						class="gust absolute flex h-[21px] -translate-x-1/2 items-center justify-center gap-[3px] rounded-[5px] px-[5px] text-[13px] font-semibold whitespace-nowrap lg:h-6 lg:gap-1.5 lg:rounded-md lg:px-2 lg:text-sm"
						style:left={left((start + end) / 2)}
						style:min-width={left(end - start)}
						style:background-color={level?.background}
						style:color={level?.color}
					>
						<svg
							viewBox="0 0 18 14"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							class="w-3.5 shrink-0 lg:w-[18px]"
						>
							<path d="M1 5h9.5a2.2 2.2 0 1 0-2.2-2.7M1 9h13.5a2.3 2.3 0 1 1-2.3 2.9" />
						</svg>
						{Math.round(speed)}<span class="hidden lg:inline">km/h</span>
					</span>
				{/each}

				{#each days as day, dayIndex (day.date)}
					{#each [6, 12, 18] as hour (hour)}
						{@const position = dayIndex * 24 + hour}
						<span
							class={[
								'absolute top-full h-[5px] w-px bg-[#6f8a96]',
								{ 'hidden min-[1120px]:block': hour !== 12 }
							]}
							style:left={left(position)}
						></span>
						<span
							class={[
								'absolute top-full mt-1.5 -translate-x-1/2 text-[13px] text-muted tabular-nums lg:mt-2',
								{
									'hidden min-[1120px]:block': hour !== 12,
									'opacity-0': hovered && Math.abs(position - hovered.position) < 6
								}
							]}
							style:left={left(position)}
						>
							{hour.toString().padStart(2, '0')}:00
						</span>
					{/each}
				{/each}

				{#if nowPosition !== null}
					<div
						class="absolute -top-1.5 bottom-0 -ml-px w-0.5 bg-ink"
						style:left={left(nowPosition)}
					></div>
					<span
						class="absolute -top-5 -translate-x-1/2 rounded-md bg-ink px-[7px] text-[13px] leading-[19px] font-semibold text-white lg:-top-[26px] lg:rounded-[7px] lg:px-2 lg:text-sm lg:leading-[22px]"
						style:left={`clamp(20px, ${left(nowPosition)}, 100% - 20px)`}
					>
						ora
					</span>
				{/if}

				{#if hovered && hoveredIndex !== null}
					{@const { temperature, rainFall, time } = hovered.forecast}
					<div class="absolute inset-y-0 w-px bg-ink" style:left={left(hovered.position)}></div>
					<div
						class="absolute size-3 -translate-1/2 rounded-full bg-temperature ring-2 ring-white"
						style:left={left(hovered.position)}
						style:top={`${temperatureY(temperature)}%`}
					></div>
					<span
						class="tooltip bg-[#b4430b]"
						style:left={left(hovered.position)}
						style:top={`${temperatureY(temperature)}%`}
						style:transform={getTemperatureLabelTransform(hoveredIndex)}
					>
						{formatTemperature(temperature)}
					</span>
					{#if rainFall > 0}
						<span
							class="tooltip mb-[5px] -translate-x-1/2 bg-rain"
							style:left={left(hovered.position + SLOT_HOURS / 2)}
							style:bottom={`${rainHeight(rainFall)}%`}
						>
							{formatNumber(rainFall)} mm
						</span>
					{/if}
					<span
						class="tooltip top-full mt-[7px] -translate-x-1/2 bg-ink"
						style:left={left(hovered.position)}
					>
						{formatHour(time)}
					</span>
				{/if}
			</div>
		</div>
	</div>
</div>

<style>
	.chart {
		--plot-top: 148px;
		--plot-height: 168px;
		--axis-height: 60px;
		--gust-space: 0px;
	}

	.has-gusts {
		--gust-space: 26px;
	}

	.chart-body {
		height: calc(var(--plot-top) + var(--gust-space) + var(--plot-height) + var(--axis-height));
	}

	.plot {
		top: calc(var(--plot-top) + var(--gust-space));
		height: var(--plot-height);
	}

	.gust {
		top: -46px;
	}

	.tooltip {
		position: absolute;
		padding: 0 7px;
		border-radius: 6px;
		color: white;
		font-size: 15px;
		font-weight: 600;
		line-height: 22px;
		white-space: nowrap;
	}

	@media (min-width: 64rem) {
		.chart {
			--plot-top: 130px;
			--plot-height: 260px;
			--axis-height: 82px;
		}

		.has-gusts {
			--gust-space: 30px;
		}

		.gust {
			top: -56px;
		}
	}
</style>
