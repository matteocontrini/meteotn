<script lang="ts">
	import { setMode, userPrefersMode } from 'mode-watcher';
</script>

{#snippet option(value: 'system' | 'light' | 'dark', label: string, iconPath: string)}
	<label title={label} class="relative cursor-pointer">
		<input
			type="radio"
			name="theme"
			{value}
			aria-label={label}
			checked={userPrefersMode.current === value}
			onchange={() => setMode(value)}
			class="peer absolute inset-0 cursor-pointer opacity-0"
		/>
		<span
			class="flex size-11 items-center justify-center rounded-[10px] text-muted peer-checked:bg-ink peer-checked:text-on-ink peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-rain"
		>
			<svg
				aria-hidden="true"
				viewBox="0 0 20 20"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
				class="size-[18px]"
			>
				<path d={iconPath} />
			</svg>
		</span>
	</label>
{/snippet}

<div role="radiogroup" aria-labelledby="theme-label" class="flex items-center gap-2.5 text-[15px]">
	<span id="theme-label" class="text-muted">Tema</span>
	<div class="flex rounded-[10px] bg-surface">
		{@render option(
			'system',
			'Automatico',
			'M4 3.5h12A1.5 1.5 0 0 1 17.5 5v7.5A1.5 1.5 0 0 1 16 14H4a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 4 3.5ZM7 17h6'
		)}
		{@render option(
			'light',
			'Chiaro',
			'M10 6.4a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2ZM10 1.8v1.7M10 16.5v1.7M1.8 10h1.7M16.5 10h1.7M4.2 4.2l1.2 1.2M14.6 14.6l1.2 1.2M15.8 4.2l-1.2 1.2M5.4 14.6l-1.2 1.2'
		)}
		{@render option('dark', 'Scuro', 'M16.5 11.8A7 7 0 0 1 8.2 3.5a7 7 0 1 0 8.3 8.3Z')}
	</div>
</div>
