<script lang="ts">
	import { formatDate, formatHour } from '#lib/forecast.ts';
	import type { RulerScale, RulerTick } from '#lib/map/ruler-scale.ts';

	interface Props {
		/** Times of the images, in order. The ruler stops only there. */
		stops: number[];
		/** Stops whose image is still loading */
		pendingStops: number[];
		/** Usual time between two images */
		interval: number;
		scale: RulerScale;
		time: number;
		/** Exact position during the animation, between two images */
		playbackPosition: number | null;
		/** Description of the selected time for screen readers */
		valueText: string;
		/** Called when the user starts to move the ruler */
		ongrab: () => void;
	}

	let {
		stops,
		pendingStops,
		interval,
		scale,
		time = $bindable(),
		playbackPosition,
		valueText,
		ongrab
	}: Props = $props();

	const MINUTE = 60 * 1000;
	const PIXELS_PER_IMAGE = 30;
	/** Free space on each side of "adesso", in number of images */
	const NOW_LABEL_SPACE = 2;
	/** Vertical wheel distance for each stop */
	const WHEEL_STEP = 30;
	const DRAG_GLIDE = 325;
	const STEP_GLIDE = 70;

	let scroller: HTMLDivElement;
	let isUserScroll = false;
	/** Turn off the native stops while a script moves the ruler */
	let isScripted = $state(false);
	let drag: { x: number; left: number; velocity: number; timestamp: number } | null = null;
	let glideRequest = 0;
	let wheelDistance = 0;
	let shownStart: number | undefined;

	let start = $derived(stops[0]);
	let minutes = $derived(Math.round((stops[stops.length - 1] - start) / MINUTE));
	let ticks = $derived(
		scale.ticks.map((tick) => ({
			...tick,
			label: getLabel(tick),
			isNow: tick.position === scale.forecastStart,
			isStop: stops.includes(tick.time),
			isPending: pendingStops.includes(tick.time)
		}))
	);

	// Follow the time when something else changes it, for example the play button
	$effect(() => {
		const target = toPixels(time);
		// Jump when new images arrive, because the same time moves to another place
		const isSameRange = start === shownStart;
		shownStart = start;

		if (playbackPosition !== null) {
			cancelAnimationFrame(glideRequest);
			scroller.scrollLeft = isMotionReduced() ? target : playbackPosition * PIXELS_PER_IMAGE;
		} else if (!isUserScroll) {
			if (isSameRange) glideTo(target, STEP_GLIDE);
			else scroller.scrollLeft = target;
		}
	});

	function isMotionReduced(): boolean {
		return matchMedia('(prefers-reduced-motion: reduce)').matches;
	}

	function toPixels(value: number): number {
		return scale.toPosition(value) * PIXELS_PER_IMAGE;
	}

	/** Label every third image, the start of the forecast, and midnight in the forecast */
	function getLabel({ time: value, position, isForecast }: RulerTick): string | null {
		if (scale.forecastStart !== null) {
			const distance = Math.abs(position - scale.forecastStart);
			if (distance === 0) return 'adesso';
			if (distance < NOW_LABEL_SPACE) return null;
		}
		const date = new Date(value);
		if (!isForecast) return value % (3 * interval) === 0 ? formatHour(date) : null;
		const hour = Number(formatHour(date).slice(0, 2));
		if (hour === 0) return formatDate(date, { weekday: 'short' });
		return hour % 3 === 0 ? formatHour(date) : null;
	}

	function getNearestStop(left: number): number {
		return stops.reduce((nearest, stop) =>
			Math.abs(toPixels(stop) - left) < Math.abs(toPixels(nearest) - left) ? stop : nearest
		);
	}

	function grab() {
		cancelAnimationFrame(glideRequest);
		isUserScroll = true;
		ongrab();
	}

	/** Give the control back, so that the ruler follows the time again */
	function release() {
		cancelAnimationFrame(glideRequest);
		isUserScroll = false;
		isScripted = false;
	}

	function handleScroll() {
		if (isUserScroll) time = getNearestStop(scroller.scrollLeft);
	}

	function handleWheel(event: WheelEvent) {
		// Trackpads already scroll sideways
		if (event.deltaX !== 0 && Math.abs(event.deltaX) >= Math.abs(event.deltaY)) {
			grab();
			return;
		}
		event.preventDefault();
		wheelDistance +=
			event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
		const steps = Math.trunc(wheelDistance / WHEEL_STEP);
		wheelDistance -= steps * WHEEL_STEP;
		if (steps !== 0) moveBy(steps);
	}

	function handlePointerDown(event: PointerEvent) {
		grab();
		// Touch uses the native scroll
		if (event.pointerType !== 'mouse' || event.button !== 0) return;
		isScripted = true;
		scroller.setPointerCapture(event.pointerId);
		drag = {
			x: event.clientX,
			left: scroller.scrollLeft,
			velocity: 0,
			timestamp: event.timeStamp
		};
	}

	function handlePointerMove(event: PointerEvent) {
		if (!drag) return;
		const left = drag.left - (event.clientX - drag.x);
		const elapsed = event.timeStamp - drag.timestamp;
		if (elapsed > 0) {
			const velocity = (left - scroller.scrollLeft) / elapsed;
			drag.velocity = drag.velocity * 0.6 + velocity * 0.4;
			drag.timestamp = event.timeStamp;
		}
		scroller.scrollLeft = left;
	}

	function handlePointerUp(event: PointerEvent) {
		if (!drag) return;
		const isStill = event.timeStamp - drag.timestamp > 80;
		const velocity = isStill ? 0 : drag.velocity;
		drag = null;
		// End on a stop
		const left = scroller.scrollLeft + velocity * DRAG_GLIDE;
		glideTo(toPixels(getNearestStop(left)), DRAG_GLIDE);
	}

	/** Move fast at first, then slow down gradually */
	function glideTo(target: number, duration: number) {
		cancelAnimationFrame(glideRequest);
		isScripted = true;
		const from = scroller.scrollLeft;
		const began = performance.now();

		const step = (now: number) => {
			const elapsed = Math.max(0, now - began);
			const left = target + (from - target) * Math.exp(-elapsed / duration);
			if (Math.abs(left - target) > 0.5 && !isMotionReduced()) {
				scroller.scrollLeft = left;
				glideRequest = requestAnimationFrame(step);
			} else {
				scroller.scrollLeft = target;
				isScripted = false;
			}
		};
		step(began);
	}

	/** Move to a later image, or to an earlier one when `steps` is negative */
	function moveBy(steps: number) {
		release();
		ongrab();
		const index = stops.indexOf(time) + steps;
		time = stops[Math.max(0, Math.min(stops.length - 1, index))];
		// At the ends the time doesn't change, so continue the movement that release() stopped
		glideTo(toPixels(time), STEP_GLIDE);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.altKey || event.ctrlKey || event.metaKey) return;
		const steps: Record<string, number> = {
			ArrowLeft: -1,
			ArrowRight: 1,
			PageDown: -3,
			PageUp: 3,
			Home: -stops.length,
			End: stops.length
		};
		const step = steps[event.key];
		if (step === undefined) return;
		event.preventDefault();
		moveBy(step);
	}

	export { moveBy, release };
</script>

<div class="relative">
	<div
		bind:this={scroller}
		role="slider"
		tabindex="0"
		aria-label="Ora dell'immagine"
		aria-valuemin={0}
		aria-valuemax={minutes}
		aria-valuenow={Math.round((time - start) / MINUTE)}
		aria-valuetext={valueText}
		class={[
			'ruler cursor-grab touch-pan-x overflow-x-scroll overscroll-x-contain rounded-lg outline-offset-2 select-none focus-visible:outline-3 focus-visible:outline-rain active:cursor-grabbing',
			{ 'snap-x snap-mandatory': !isScripted && playbackPosition === null }
		]}
		onscroll={handleScroll}
		onwheel={handleWheel}
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerUp}
		onpointercancel={handlePointerUp}
		onkeydown={handleKeydown}
	>
		<div class="track relative h-12" style:--length={`${scale.length * PIXELS_PER_IMAGE}px`}>
			{#each ticks as { time: tickTime, isForecast, label, isNow, isStop, isPending } (tickTime)}
				<div
					class={[
						'tick absolute top-0 w-0.5 -translate-x-1/2 rounded-full',
						label ? 'h-6' : 'h-4',
						isForecast ? 'bg-rain' : label ? 'bg-ink' : 'bg-[#6f8a96]',
						{ 'snap-center': isStop, 'opacity-25': !isStop || isPending }
					]}
					style:--offset={`${toPixels(tickTime)}px`}
				></div>
				{#if label}
					<div
						class={[
							'tick absolute top-7 -translate-x-1/2 text-sm leading-tight tabular-nums',
							isNow ? 'font-semibold text-ink' : 'text-muted'
						]}
						style:--offset={`${toPixels(tickTime)}px`}
					>
						{label}
					</div>
				{/if}
			{/each}
		</div>
	</div>
	<div
		class="pointer-events-none absolute -top-1 left-1/2 h-9 w-[3px] -translate-x-1/2 rounded-full bg-temperature"
	></div>
</div>

<style>
	.ruler {
		container-type: inline-size;
		scrollbar-width: none;
		mask-image: linear-gradient(
			to right,
			transparent,
			black 36px,
			black calc(100% - 36px),
			transparent
		);
	}

	.ruler::-webkit-scrollbar {
		display: none;
	}

	/* Half of the ruler is empty on each side, so that the first and last image reach the center */
	.track {
		width: calc(100cqw + var(--length));
	}

	.tick {
		left: calc(50cqw + var(--offset));
	}
</style>
