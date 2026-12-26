<script lang="ts">
	interface Props {
		design: 'classic' | 'new';
	}

	let { design }: Props = $props();
</script>

<!-- Reload the page, because the classic design has no dark theme and ModeWatcher keeps its class on <html> -->
<form method="POST" action="?/design" class="pb-10 text-center text-sm">
	<input type="hidden" name="design" value={design} />
	<button type="submit" class="cursor-pointer p-2 underline">
		{design === 'classic' ? 'Torna alla versione precedente' : 'Prova la nuova versione'}
	</button>
</form>
