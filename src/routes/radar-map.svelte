<script lang="ts">
	import type { Town } from '$lib/api';
	import { getLegendGradient } from '$lib/radar/colors';
	import {
		IMAGE_INTERVAL,
		loadImages,
		removeRepeatedImages,
		type RadarImage
	} from '$lib/radar/images';
	import { RadarLayer } from '$lib/radar/layer';
	import { mode } from 'mode-watcher';
	import MapPanel from './map-panel.svelte';

	interface Props {
		town: Town;
	}

	let { town }: Props = $props();

	const layer = new RadarLayer();
	let loaded: RadarImage[] = [];
	let isDark = $derived(mode.current === 'dark');

	$effect(() => layer.setDark(isDark));

	function load(onload: (images: RadarImage[]) => void): Promise<void> {
		return loadImages(loaded, (next) => {
			loaded = next;
			onload(removeRepeatedImages(next));
		});
	}
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- the links go to other sites -->
<MapPanel
	{town}
	title="Radar"
	interval={IMAGE_INTERVAL}
	{layer}
	theme={isDark ? 'dark' : 'light'}
	bounds={[10.4, 45.65, 12, 46.55]}
	maxBounds={[8.2, 44.6, 14.2, 48.3]}
	{load}
>
	{#snippet credits()}
		<a href="https://www.meteotrentino.it">Meteotrentino</a>
	{/snippet}
	{#snippet legend()}
		<div class="w-[104px] @2xl:w-[150px]">
			<div class="h-2 rounded-full" style:background={getLegendGradient(isDark)}></div>
			<div class="mt-1 flex justify-between leading-tight">
				<span>debole</span>
				<span>forte</span>
			</div>
		</div>
	{/snippet}
</MapPanel>
