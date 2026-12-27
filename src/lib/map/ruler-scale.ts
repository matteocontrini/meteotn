import type { MapImage } from './layer';

const FORECAST_INTERVAL = 60 * 60 * 1000;

export type RulerTick = { time: number; position: number; isForecast: boolean };

/** Positions on the ruler. The distance between two images is 1, also when the forecast has longer intervals. */
export type RulerScale = {
	ticks: RulerTick[];
	/** Position of the last image */
	length: number;
	/** Position of the last image before the forecast. Null when there is only one of the two. */
	forecastStart: number | null;
	toPosition: (time: number) => number;
};

export function createRulerScale(images: MapImage[], interval: number): RulerScale {
	const ticks: RulerTick[] = [];
	const addTicks = (times: number[], step: number, isForecast: boolean) => {
		if (times.length === 0) return;
		const start = ticks.length === 0 ? 0 : ticks[ticks.length - 1].position + 1;
		const count = Math.round((times[times.length - 1] - times[0]) / step) + 1;
		for (let index = 0; index < count; index++) {
			ticks.push({ time: times[0] + index * step, position: start + index, isForecast });
		}
	};
	const getTimes = (isForecast: boolean) =>
		images.filter((image) => !!image.isForecast === isForecast).map(({ time }) => time);
	addTicks(getTimes(false), interval, false);
	addTicks(getTimes(true), FORECAST_INTERVAL, true);

	const firstForecast = ticks.findIndex(({ isForecast }) => isForecast);
	const positions = new Map(ticks.map(({ time, position }) => [time, position]));
	return {
		ticks,
		length: ticks[ticks.length - 1]?.position ?? 0,
		forecastStart: firstForecast > 0 ? ticks[firstForecast - 1].position : null,
		toPosition: (time) => positions.get(time) ?? 0
	};
}
