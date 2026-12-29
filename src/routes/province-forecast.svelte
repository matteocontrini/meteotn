<script lang="ts">
	import { resolve } from '$app/paths';
	import type { DayData, IconMappings } from '#lib/types.ts';
	import {
		formatDate,
		formatDayTitle,
		formatHour,
		formatTemperature,
		getDayIconUrl,
		isToday
	} from '#lib/forecast.ts';
	import { RELIEF_ASPECT_RATIO } from '#lib/map/relief.ts';
	import type { ProvinceDay } from '#lib/server/province.ts';
	import { getTownRoute } from '#lib/town-path.ts';
	import ArrowIcon from './arrow-icon.svelte';

	interface Props {
		days: DayData[];
		/** Forecast of the province for each day, or null when it is not available */
		provinceDays: (ProvinceDay | null)[];
		icons: IconMappings;
	}

	let { days, provinceDays, icons }: Props = $props();

	let selectedDayIndex = $state(0);

	let day = $derived(days[selectedDayIndex] ?? days[0]);
	let province = $derived(provinceDays[selectedDayIndex] ?? null);
	let facts = $derived(
		province
			? [
					{
						label: 'Massima prevista',
						place: formatTowns(province.warmest.towns),
						value: formatTemperature(province.warmest.value)
					},
					{
						label: 'Minima prevista',
						place: formatTowns(province.coldest.towns),
						value: formatTemperature(province.coldest.value)
					},
					...(province.freezingLevel === null
						? []
						: [
								{
									label: 'Zero termico',
									place: 'Trento',
									value: `${Math.round(province.freezingLevel)} m`
								}
							])
				]
			: []
	);

	function formatTowns(names: string[]): string {
		if (names.length <= 3) return names.join(', ');
		const [first, second, ...others] = names;
		return `${first}, ${second} e altre ${others.length}`;
	}
</script>

<section aria-label="Previsione per il Trentino">
	<div class="flex" role="group" aria-label="Giorno">
		{#each days as { date }, index (date)}
			<button
				type="button"
				aria-pressed={index === selectedDayIndex}
				onclick={() => (selectedDayIndex = index)}
				class={[
					'min-h-[46px] min-w-0 flex-1 cursor-pointer rounded-t-[14px] text-[13px] font-semibold whitespace-nowrap min-[380px]:text-sm md:min-h-[52px] lg:text-[17px]',
					index === selectedDayIndex ? 'bg-surface' : 'hover:text-rain'
				]}
			>
				{#if isToday(date)}
					oggi
				{:else}
					<span class="lg:hidden">{formatDate(date, { weekday: 'short', day: 'numeric' })}</span>
					<span class="hidden lg:inline">
						{formatDate(date, { weekday: 'long', day: 'numeric' })}
					</span>
				{/if}
			</button>
		{/each}
	</div>

	<div
		class={[
			'overflow-hidden bg-surface',
			selectedDayIndex === 0 ? 'rounded-r-[14px] rounded-b-[14px]' : 'rounded-[14px]',
			{
				'rounded-tr-none': selectedDayIndex === days.length - 1,
				'min-[1180px]:grid min-[1180px]:grid-cols-[minmax(0,1fr)_340px]': province
			}
		]}
	>
		{#if province}
			<div
				class="relative aspect-[1.24] overflow-hidden min-[1180px]:aspect-auto min-[1180px]:min-h-[700px]"
			>
				<!-- Cover the box, and crop the edges of the image that are far from the province -->
				<div
					class="relief absolute top-1/2 left-1/2 min-h-full min-w-[116%] -translate-1/2 bg-cover"
					style:aspect-ratio={RELIEF_ASPECT_RATIO}
					data-sveltekit-preload-data="tap"
				>
					{#each province.places as { slug, label, phoneLabel, isDesktopOnly, x, y, forecast } (slug)}
						<a
							href={resolve(getTownRoute(day.date), { town: slug })}
							class={[
								'place absolute -translate-1/2 flex-col items-center leading-[1.15] whitespace-nowrap hover:text-rain',
								isDesktopOnly ? 'hidden md:flex' : 'flex'
							]}
							style:left={`${x * 100}%`}
							style:top={`${y * 100}%`}
						>
							<span
								class="text-center text-xs leading-[1.15] font-semibold whitespace-pre md:hidden"
							>
								{phoneLabel}
							</span>
							<span
								class="hidden text-center text-sm leading-[1.15] font-semibold whitespace-pre md:inline lg:text-[15px]"
							>
								{label}
							</span>
							<span class="flex items-center gap-0.5 md:gap-1">
								<img
									src={getDayIconUrl(icons, forecast.skyCondition)}
									alt={icons[forecast.skyCondition].name}
									class="size-[26px] md:size-9"
								/>
								<span class="font-bold md:text-xl">
									{formatTemperature(forecast.temperatureMaximum)}
								</span>
								<span class="hidden text-[17px] text-muted md:inline">
									{formatTemperature(forecast.temperatureMinimum)}
								</span>
							</span>
						</a>
					{/each}
				</div>
			</div>
		{/if}

		<div
			class="flex flex-col justify-between gap-4 px-4 pt-4 pb-2 md:gap-5 md:px-7 md:pt-7 md:pb-4"
		>
			<div>
				<h2 class="text-[22px] leading-tight font-semibold tracking-tight md:text-[26px]">
					{formatDayTitle(day.date)}
				</h2>
				{#if day.bulletin !== undefined}
					<h3 class="mt-3 leading-snug font-semibold md:mt-4 md:text-[17px]">
						Bollettino provinciale
					</h3>
					{#if day.bulletin}
						<p class="mt-1 leading-normal text-pretty md:text-[17px]">{day.bulletin.content}</p>
						<p class="mt-2 text-[15px] text-muted">
							Aggiornato il
							{formatDate(day.bulletin.lastUpdate, { day: 'numeric', month: 'long' })}
							alle {formatHour(day.bulletin.lastUpdate)}
						</p>
					{:else}
						<p class="mt-1 leading-normal text-muted md:text-[17px]">
							Il bollettino non è disponibile. Riprova tra qualche minuto.
						</p>
					{/if}
				{/if}
			</div>
			<div>
				{#if facts.length > 0}
					<dl>
						{#each facts as { label, place, value } (label)}
							<div
								class="flex items-center justify-between gap-3 border-t border-hairline py-2.5 leading-snug"
							>
								<dt>
									{label}
									<span class="block text-[15px] text-muted">{place}</span>
								</dt>
								<dd class="text-[21px] font-semibold whitespace-nowrap">{value}</dd>
							</div>
						{/each}
					</dl>
				{/if}
				<a
					href={resolve('/localita')}
					class="flex min-h-[52px] items-center justify-between gap-3 border-t border-hairline font-semibold hover:text-rain"
				>
					Tutte le località
					<ArrowIcon />
				</a>
			</div>
		</div>
	</div>
</section>

<style>
	.relief {
		background-image: url('#lib/assets/relief-light.webp');
	}

	:global(.dark) .relief {
		background-image: url('#lib/assets/relief-dark.webp');
	}

	.place {
		text-shadow:
			0 0 3px var(--color-mist),
			0 0 3px var(--color-mist),
			0 0 5px var(--color-mist),
			0 0 5px var(--color-mist);
	}
</style>
