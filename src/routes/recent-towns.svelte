<script lang="ts">
	import type { IconMappings, TownForecast } from '#lib/types.ts';
	import { formatTemperature, getDayIconUrl } from '#lib/forecast.ts';

	interface Props {
		towns: { slug: string; name: string; forecast: TownForecast | null }[];
		icons: IconMappings;
		onselect: (slug: string) => void;
	}

	let { towns, icons, onselect }: Props = $props();
</script>

<section
	class="flex min-w-0 flex-col gap-1.5 md:flex-row md:flex-wrap md:items-center md:gap-x-3.5 md:gap-y-2"
>
	<h2 class="px-1 text-[15px] text-muted md:px-0">Località recenti</h2>
	<ul
		class="-mx-3 flex gap-2 overflow-x-auto px-3 md:mx-0 md:flex-wrap md:gap-2.5 md:overflow-visible md:px-0"
	>
		{#each towns as { slug, name, forecast } (slug)}
			<li class="shrink-0">
				<button
					type="button"
					onclick={() => onselect(slug)}
					class="flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] bg-rain/10 px-3 whitespace-nowrap hover:bg-rain/18 md:px-3.5 dark:bg-raised dark:hover:bg-rain/30"
				>
					<span class="font-semibold">{name}</span>
					{#if forecast}
						<img
							src={getDayIconUrl(icons, forecast.skyCondition)}
							alt={icons[forecast.skyCondition].name}
							class="size-[26px]"
						/>
						<span class="font-semibold">{formatTemperature(forecast.temperatureMaximum)}</span>
						<span class="text-muted">{formatTemperature(forecast.temperatureMinimum)}</span>
					{/if}
				</button>
			</li>
		{/each}
	</ul>
</section>
