<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { ModeWatcher, userPrefersMode } from 'mode-watcher';
	import { onMount } from 'svelte';
	import ClassicPage from '../classic/classic-page.svelte';
	import DesignSwitch from '../design-switch.svelte';
	import ThemeSwitch from '../theme-switch.svelte';
	import TownPage from '../town-page.svelte';
	import { addRecentTown } from '$lib/recent-towns';
	import { getCanonicalUrl } from '$lib/site';

	const LIGHT_BACKGROUND = '#f2f8fe';
	const DARK_BACKGROUND = '#0b1820';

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
	<title>Meteo {town.name}: previsioni a 5 giorni e radar</title>
	<link rel="canonical" href={getCanonicalUrl(town.slug)} />
	<meta name="description" content="Previsioni meteo per {town.name} ({town.elevation} m) per i prossimi 5 giorni." />
	{#if data.isClassicDesign}
		<meta name="theme-color" content="#ffffff" />
	{:else}
		<meta
			name="theme-color"
			media="(prefers-color-scheme: light)"
			content={userPrefersMode.current === 'dark' ? DARK_BACKGROUND : LIGHT_BACKGROUND}
		/>
		<meta
			name="theme-color"
			media="(prefers-color-scheme: dark)"
			content={userPrefersMode.current === 'light' ? LIGHT_BACKGROUND : DARK_BACKGROUND}
		/>
	{/if}
</svelte:head>

{#if data.isClassicDesign}
	<ClassicPage {town} {towns} {icons} {days} bind:selectedDayIndex />
	<DesignSwitch design="new" />
{:else}
	<ModeWatcher />
	<div data-design="new" class="font-instrument text-ink">
		<TownPage
			{town}
			{towns}
			{icons}
			{days}
			showSunshine={data.showSunshine}
			bind:selectedDayIndex
		/>
		<ThemeSwitch />
		<DesignSwitch design="classic" />
	</div>
{/if}
