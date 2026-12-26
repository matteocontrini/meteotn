<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import ClassicPage from '../classic/classic-page.svelte';
	import DesignSwitch from '../design-switch.svelte';
	import TownPage from '../town-page.svelte';
	import { addRecentTown } from '$lib/recent-towns';

	let { data } = $props();
	let icons = $derived(data.icons);
	let days = $derived(data.days);
	let town = $derived(data.town);
	let towns = $derived(data.towns);

	let selectedDayIndex = $state(0);

	onMount(() => {
		if (town) {
			addRecentTown(town);
		}

		const refresh = () => void invalidateAll();
		const interval = window.setInterval(refresh, 15 * 60 * 1000);
		window.addEventListener('focus', refresh);

		return () => {
			window.clearInterval(interval);
			window.removeEventListener('focus', refresh);
		};
	});
</script>

<svelte:head>
	<title>Meteo {town.name}</title>
	<meta name="description" content="Previsioni meteo per {town.name} ({town.elevation} m) per i prossimi 5 giorni." />
	<meta name="theme-color" content={data.isClassicDesign ? '#ffffff' : '#f2f8fe'} />
</svelte:head>

{#if data.isClassicDesign}
	<ClassicPage {town} {towns} {icons} {days} bind:selectedDayIndex />
	<DesignSwitch design="new" />
{:else}
	<div data-design="new" class="font-instrument text-ink">
		<TownPage
			{town}
			{towns}
			{icons}
			{days}
			showSunshine={data.showSunshine}
			bind:selectedDayIndex
		/>
		<DesignSwitch design="classic" />
	</div>
{/if}
