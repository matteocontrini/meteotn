<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
	}

	let { class: className }: Props = $props();
</script>

<p
	role="status"
	class={[
		'loading absolute z-10 flex h-9 items-center gap-2 rounded-[10px] bg-raised pr-3.5 pl-3 text-[15px] shadow-md',
		className
	]}
>
	<span
		class="size-4 animate-spin rounded-full border-[2.5px] border-grid border-t-ink motion-reduce:animate-none"
	></span>
	Caricamento…
</p>

<style>
	/* Don't show the message when the data loads immediately */
	.loading {
		animation: appear 0s 0.2s backwards;
	}

	@keyframes appear {
		from {
			visibility: hidden;
		}
	}
</style>
