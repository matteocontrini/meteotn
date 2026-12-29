<script lang="ts">
	import type { Town } from '#lib/types.ts';
	import { onMount, type Component } from 'svelte';

	interface Props {
		title: string;
		town: Town;
		/** Import the map component */
		load: () => Promise<{ default: Component<{ town: Town }> }>;
	}

	let { title, town, load }: Props = $props();

	let container: HTMLDivElement;
	let Map = $state.raw<Component<{ town: Town }>>();
	let hasError = $state(false);

	onMount(() => {
		// The map is heavy, so load it only when the user gets close to it
		const observer = new IntersectionObserver(
			async ([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				try {
					Map = (await load()).default;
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

<section class="min-w-0">
	<h2 class="px-2 text-[22px] leading-tight font-semibold tracking-tight md:px-0 md:text-[26px]">
		{title}
	</h2>
	<div bind:this={container} class="mt-3.5 h-[472px] md:h-[552px]">
		{#if Map}
			<Map {town} />
		{:else}
			<div class="flex h-full items-center justify-center rounded-[14px] bg-surface p-6 text-muted">
				{hasError ? 'La mappa non è disponibile. Ricarica la pagina.' : 'Caricamento…'}
			</div>
		{/if}
	</div>
</section>
