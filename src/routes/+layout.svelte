<script lang="ts">
	import '@fontsource-variable/instrument-sans';
	import './app.css';
	import { afterNavigate } from '$app/navigation';
	import { ModeWatcher, userPrefersMode } from 'mode-watcher';
	import favicon from '$lib/assets/favicon.svg';

	const LIGHT_BACKGROUND = '#f2f8fe';
	const DARK_BACKGROUND = '#0b1820';

	let { children } = $props();

	// Count client-side navigations. The GoatCounter script counts only the first page
	afterNavigate(({ from, to, type }) => {
		if (type === 'enter' || from?.url.pathname === to?.url.pathname) return;
		if (window.goatcounter?.no_onload) return;

		window.goatcounter?.count?.();
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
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
</svelte:head>

<ModeWatcher />

{@render children()}
