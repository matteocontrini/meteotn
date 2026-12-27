<script lang="ts">
	import { resolve } from '$app/paths';
	import { SITE_NAME } from '$lib/site';
</script>

<a
	href={resolve('/')}
	class="-mt-2 flex min-h-9 w-fit items-center gap-1.5 text-[15px] font-semibold text-muted hover:text-rain md:text-base"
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
	{SITE_NAME}
</a>
