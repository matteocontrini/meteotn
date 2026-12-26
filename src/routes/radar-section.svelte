<script lang="ts">
	import type { Town } from '$lib/api';
	import { onMount } from 'svelte';
	import type RadarMapComponent from './radar-map.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	let container: HTMLDivElement;
	let RadarMap = $state.raw<typeof RadarMapComponent>();
	let hasError = $state(false);

	onMount(() => {
		// The map is heavy, so load it only when the user gets close to it
		const observer = new IntersectionObserver(
			async ([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				try {
					RadarMap = (await import('./radar-map.svelte')).default;
				} catch (error) {
					console.error(error);
					hasError = true;
				}
			},
			{ rootMargin: '600px 0px' }
		);
		observer.observe(container);
		return () => observer.disconnect();
	});
</script>

<section class="mt-8 md:mt-10">
	<h2 class="px-2 text-[22px] leading-tight font-semibold tracking-tight md:px-0 md:text-[26px]">
		Radar
	</h2>
	<div bind:this={container} class="mt-3.5 h-[472px] md:h-[552px]">
		{#if RadarMap}
			<RadarMap {town} />
		{:else}
			<div class="flex h-full items-center justify-center rounded-[14px] bg-surface p-6 text-muted">
				{hasError ? 'La mappa non è disponibile. Ricarica la pagina.' : 'Carico la mappa…'}
			</div>
		{/if}
	</div>
</section>
