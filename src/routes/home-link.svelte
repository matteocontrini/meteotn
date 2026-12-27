<script lang="ts">
	import { resolve } from '$app/paths';
	import Logo from './logo.svelte';
</script>

<a
	href={resolve('/')}
	class="-mt-2 flex min-h-9 w-fit items-center gap-1.5 text-muted hover:text-rain"
>
	<svg
		aria-hidden="true"
		viewBox="0 0 16 16"
		fill="none"
		stroke="currentColor"
		stroke-width="2"
		stroke-linecap="round"
		stroke-linejoin="round"
		class="size-4 shrink-0"
	>
		<path d="M13 8H3m4.5-4.5L3 8l4.5 4.5" />
	</svg>
	<Logo class="h-[13px]" />
</a>
