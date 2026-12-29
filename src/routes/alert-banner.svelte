<script lang="ts">
	import { ALERTS_URL, type Alert, type AlertLevel } from '#lib/alerts.ts';
	import ArrowIcon from './arrow-icon.svelte';

	interface Props {
		/** Alerts in progress, from the highest level */
		alerts: Alert[];
	}

	let { alerts }: Props = $props();

	const COLORS: Record<AlertLevel, string> = {
		gialla: 'bg-alert-yellow text-[#12303d]',
		arancione: 'bg-alert-orange text-[#12303d]',
		rossa: 'bg-alert-red text-white'
	};
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- The link goes to another site -->
<section
	aria-label="Allerta in corso"
	class={[
		'flex flex-col gap-3 rounded-[14px] px-4 py-3.5 md:flex-row md:items-center md:gap-5 md:px-7 md:py-4',
		COLORS[alerts[0].level ?? 'gialla']
	]}
>
	<ul class="flex min-w-0 flex-1 flex-col gap-3">
		{#each alerts as { title, text }, index (index)}
			<li class="flex gap-3">
				<svg
					aria-hidden="true"
					viewBox="0 0 20 20"
					fill="none"
					class="mt-0.5 size-6 shrink-0 stroke-[#12303d] md:size-7"
				>
					<path
						d="M10 2.2 18.6 17.5H1.4Z"
						stroke-width="1.5"
						stroke-linejoin="round"
						class="fill-white"
					/>
					<path d="M10 8v4.2M10 14.6v.3" stroke-width="1.8" stroke-linecap="round" />
				</svg>
				<div class="min-w-0">
					<h2 class="text-lg leading-snug font-semibold first-letter:uppercase md:text-xl">
						{title}
					</h2>
					{#if text}
						<p class="line-clamp-4 leading-normal text-pretty md:line-clamp-3">{text}</p>
					{/if}
				</div>
			</li>
		{/each}
	</ul>
	<a
		href={ALERTS_URL}
		class="flex min-h-12 shrink-0 items-center justify-center gap-2.5 rounded-[10px] bg-[#12303d] px-5 font-semibold whitespace-nowrap text-white hover:bg-[#1f4656]"
	>
		Leggi l'avviso
		<ArrowIcon />
	</a>
</section>
