import { untrack } from 'svelte';
import type { ImageLayer, MapImage } from './layer';
import { createRulerScale } from './ruler-scale';

const MINUTE = 60 * 1000;
const PAUSE_AT_END = 1500;

interface Options<T extends MapImage> {
	layer: ImageLayer<T>;
	/** Usual time between two images */
	interval: number;
	/** Time that each image stays on the map during the animation */
	playInterval: number;
	/**
	 * Load the images that are not in `current`, then call `onload` with all of them.
	 * Load only the latest image until `mustLoadAll` is true, if `hasLazyHistory` is set.
	 */
	load: (current: T[], onload: (images: T[]) => void, mustLoadAll: boolean) => Promise<void>;
	hasLazyHistory?: boolean;
	/** Select the images to show */
	filter?: (images: T[]) => T[];
	/** Get the name of the data that is not in the images, for example when a source fails */
	getMissing?: (images: T[]) => string | null;
}

/** Load the images of a map layer, select the one to show, and run the animation */
export class ImagePlayer<T extends MapImage> {
	readonly #options: Options<T>;

	images = $state.raw<T[]>([]);
	time = $state(0);
	isPlaying = $state(false);
	/** Exact position on the ruler during the animation, between two images */
	playbackPosition = $state<number | null>(null);
	isLoadingHistory = $state(false);
	hasError = $state(false);
	now = $state(Date.now());
	/** Whether the first update has finished */
	#hasUpdated = $state(false);

	/** All the images, also the ones that `filter` removes */
	#loaded: T[] = [];
	#mustLoadAll = false;
	#pendingUpdate: Promise<void> | null = null;
	#releaseRuler = () => {};

	stops = $derived(this.images.map((image) => image.time));
	/** Stops whose image is still loading */
	pendingStops = $derived(
		this.isLoadingHistory
			? this.images.filter(({ isLoaded }) => !isLoaded).map((image) => image.time)
			: []
	);
	scale = $derived.by(() => createRulerScale(this.images, this.interval));
	latest = $derived(getLatest(this.images));
	isForecast = $derived(this.images.some((image) => image.time === this.time && image.isForecast));
	/** Name of the data that is not available */
	missing = $derived.by(() =>
		this.#hasUpdated && this.images.length > 0
			? (this.#options.getMissing?.(this.images) ?? null)
			: null
	);
	minutesAgo = $derived(Math.max(0, Math.floor((this.now - this.time) / MINUTE)));

	constructor(options: Options<T>) {
		this.#options = options;
	}

	get layer(): ImageLayer<T> {
		return this.#options.layer;
	}

	get interval(): number {
		return this.#options.interval;
	}

	/**
	 * Load the images now, every minute, and when the user comes back to the page.
	 * Call `releaseRuler` when the ruler must follow the time again. Return a function that stops.
	 */
	start(releaseRuler: () => void): () => void {
		this.#releaseRuler = releaseRuler;
		const refresh = () => {
			if (document.hidden) return;
			this.now = Date.now();
			if (!this.#pendingUpdate) void this.#update();
		};

		refresh();
		const interval = setInterval(refresh, MINUTE);
		document.addEventListener('visibilitychange', refresh);
		return () => {
			clearInterval(interval);
			document.removeEventListener('visibilitychange', refresh);
		};
	}

	/** Show the image of the selected time. Call it in an effect. */
	syncLayer() {
		this.layer.setIndex(Math.max(0, this.stops.indexOf(this.time)));
	}

	/** Run the animation while `isPlaying` is true. Call it in an effect, and return the cleanup. */
	animate(): (() => void) | undefined {
		if (!this.isPlaying || this.isLoadingHistory) return;

		// Start again when new images change the positions
		const { length, toPosition } = this.scale;
		const { stops } = this;
		const { playInterval } = this.#options;
		let current = toPosition(untrack(() => this.time));
		let previous = performance.now();
		let waited = 0;
		const step = (timestamp: number) => {
			const elapsed = timestamp - previous;
			previous = timestamp;
			if (current >= length) {
				waited += elapsed;
				if (waited > PAUSE_AT_END) {
					current = 0;
					waited = 0;
				}
			} else {
				current += elapsed / playInterval;
			}
			current = Math.min(length, current);
			this.playbackPosition = current;
			this.time = stops.findLast((stop) => toPosition(stop) <= current) ?? stops[0];
			request = requestAnimationFrame(step);
		};
		let request = requestAnimationFrame(step);
		return () => {
			cancelAnimationFrame(request);
			this.playbackPosition = null;
		};
	}

	togglePlay() {
		// Don't stop the ruler during a pause, because it can still be moving to the first image
		if (!this.isPlaying) this.#releaseRuler();
		void this.requestHistory();
		const { time, latest, stops } = this;
		if (!this.isPlaying && (time === latest || time === stops[stops.length - 1])) {
			this.time = stops[0];
		}
		this.isPlaying = !this.isPlaying;
	}

	pause() {
		this.isPlaying = false;
	}

	/** Load the images that `hasLazyHistory` leaves out at the start */
	async requestHistory() {
		if (!this.#options.hasLazyHistory || this.#mustLoadAll) return;
		this.#mustLoadAll = true;
		this.isLoadingHistory = true;
		await this.#pendingUpdate;
		await this.#update();
		this.isLoadingHistory = false;
	}

	#update(): Promise<void> {
		const { load, filter } = this.#options;
		const onload = (next: T[]) => {
			this.#loaded = next;
			this.#show(filter ? filter(next) : next);
		};
		this.#pendingUpdate = load(this.#loaded, onload, this.#mustLoadAll)
			.catch((error) => console.error(error))
			.finally(() => {
				this.hasError = this.images.length === 0;
				this.#hasUpdated = true;
				this.#pendingUpdate = null;
			});
		return this.#pendingUpdate;
	}

	#show(next: T[]) {
		const { stops, latest } = this;
		const isAtLatest = this.time === latest;
		const nextLatest = getLatest(next);
		const isSameRange =
			next[0].time === stops[0] &&
			nextLatest === latest &&
			next[next.length - 1].time === stops[stops.length - 1];
		// Don't interrupt the user when the ruler doesn't change
		if (!isSameRange) this.#releaseRuler();
		this.layer.setImages(next);
		this.images = next;
		const isAvailable = next.some((image) => image.time === this.time);
		if ((isAtLatest && !this.isPlaying) || !isAvailable) this.time = nextLatest;
	}
}

/** Get the time of the last image before the forecast, or the first forecast when there are none */
function getLatest(images: MapImage[]): number {
	return (images.findLast(({ isForecast }) => !isForecast) ?? images[0])?.time ?? 0;
}
