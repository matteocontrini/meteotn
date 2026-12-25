<script lang="ts">
	import '@fontsource-variable/instrument-sans';
	import '@fontsource-variable/inter';
	import './app.css';
	import { afterNavigate } from '$app/navigation';
	import favicon from '$lib/assets/favicon.svg';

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
</svelte:head>

{@render children()}
