<script lang="ts">
	import { ALERTS_URL } from '#lib/alerts.ts';

	interface Props {
		/** False when the source of the alerts is not available */
		isAvailable: boolean;
	}

	let { isAvailable }: Props = $props();
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- The link goes to another site -->
<a
	href={ALERTS_URL}
	class="flex min-h-11 items-center gap-2 rounded-[10px] bg-surface px-3 font-semibold hover:bg-rain/10 md:bg-transparent md:px-3.5 md:whitespace-nowrap"
>
	<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" class="size-5 shrink-0">
		<circle cx="10" cy="10" r="9" class={isAvailable ? 'fill-[#2a7a4b]' : 'fill-muted'} />
		<path
			d={isAvailable ? 'm6 10.3 2.7 2.7L14 7.5' : 'M10 5.5v5.2M10 14v.3'}
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			class={isAvailable ? 'stroke-white' : 'stroke-surface'}
		/>
	</svg>
	{isAvailable ? 'Nessuna allerta in corso' : 'Stato delle allerte non disponibile'}
</a>
