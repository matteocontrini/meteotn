<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	interface Props {
		class?: ClassValue;
	}

	let { class: className }: Props = $props();
</script>

<svg aria-hidden="true" viewBox="0 0 12 15" fill="currentColor" class={['shrink-0', className]}>
	<path d="M6 .5C4 4 1 6.5 1 9.5a5 5 0 0 0 10 0C11 6.5 8 4 6 .5Z" />
</svg>
