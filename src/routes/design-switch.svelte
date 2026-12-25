<script lang="ts">
	import { enhance } from '$app/forms';

	interface Props {
		design: 'classic' | 'new';
	}

	let { design }: Props = $props();
</script>

<form method="POST" action="?/design" use:enhance class="pb-10 text-center text-sm">
	<input type="hidden" name="design" value={design} />
	<button type="submit" class="cursor-pointer p-2 underline">
		{design === 'classic' ? 'Torna alla versione precedente' : 'Prova la nuova versione'}
	</button>
</form>
