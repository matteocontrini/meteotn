<script lang="ts">
	import '@fontsource-variable/instrument-sans';
	import '@fontsource-variable/inter';
	import './app.css';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
