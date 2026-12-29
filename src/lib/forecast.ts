import { TZDate } from '@date-fns/tz';
import type { DayData, HourlyForecast, IconMappings } from '#lib/types.ts';

const TIME_ZONE = 'Europe/Rome';
const ICONS_URL = 'https://meteo.report/images/icons';

export const SLOT_HOURS = 3;

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
	return new Intl.DateTimeFormat('it-IT', { ...options, timeZone: TIME_ZONE }).format(date);
}

export function formatHour(date: Date): string {
	return formatDate(date, { hour: '2-digit', minute: '2-digit' });
}

export function formatNumber(value: number): string {
	return new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 }).format(value);
}

export function formatTemperature(value: number): string {
	return `${value}°`.replace('-', '−');
}

/** Format a measured temperature, always with one decimal */
export function formatMeasuredTemperature(value: number): string {
	const options = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
	return `${new Intl.NumberFormat('it-IT', options).format(value)}°`.replace('-', '−');
}

/** Format a day as "Oggi, 27 dicembre" or "Lunedì 28 dicembre" */
export function formatDayTitle(date: Date): string {
	if (isToday(date)) return `Oggi, ${formatDate(date, { day: 'numeric', month: 'long' })}`;
	const text = formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Day in Italy as YYYY-MM-DD */
export function getDateKey(date: Date): string {
	return new Intl.DateTimeFormat('en-CA', {
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		timeZone: TIME_ZONE
	}).format(date);
}

/** Hour of the day in Italy, with minutes as decimals */
export function getLocalHour(date: Date): number {
	const local = new TZDate(date, TIME_ZONE);
	return local.getHours() + local.getMinutes() / 60;
}

export function isToday(date: Date): boolean {
	return getDateKey(date) === getDateKey(new Date());
}

export function isCurrentTimeSlot(time: Date): boolean {
	const elapsed = Date.now() - time.getTime();
	return elapsed >= 0 && elapsed < SLOT_HOURS * 60 * 60 * 1000;
}

export function getHourIconUrl(icons: IconMappings, forecast: HourlyForecast): string {
	const icon = icons[forecast.skyCondition];
	const hour = getLocalHour(forecast.time);
	const isNight = hour >= 18 || hour < 6;
	return `${ICONS_URL}/${isNight && icon.night ? icon.night : icon.day}`;
}

export function getDayIconUrl(icons: IconMappings, skyCondition: string): string {
	return `${ICONS_URL}/${icons[skyCondition].day}`;
}

/** Number of filled drops (0-4) for the rain that falls in a time slot */
export function getRainDrops(millimeters: number): number {
	if (millimeters === 0) return 0;
	if (millimeters < 4) return 1;
	if (millimeters < 8) return 2;
	if (millimeters < 12) return 3;
	return 4;
}

const GUST_LEVELS = [
	{ from: 80, background: 'var(--color-gust-80)', color: 'var(--color-on-gust-80)' },
	{ from: 60, background: 'var(--color-gust-60)', color: 'var(--color-on-gust-60)' },
	{ from: 40, background: 'var(--color-gust-40)', color: 'var(--color-on-gust-40)' }
];

/** Color level of strong gusts, or undefined below 40 km/h */
export function getGustLevel(speed: number) {
	return GUST_LEVELS.find((level) => speed >= level.from);
}

export type ChartAxes = {
	minTemperature: number;
	maxTemperature: number;
	maxRain: number;
	lines: { position: number; temperature: number; rain: number }[];
};

/**
 * Compute temperature and rain axes that share the same grid lines.
 * Temperature lines are 5 degrees apart. The rain axis is at least 12 mm.
 */
export function getChartAxes(days: DayData[]): ChartAxes {
	const hours = days.flatMap((day) => day.hourlyForecasts);
	const temperatures = hours.map((hour) => hour.temperature);

	// Leave at least 3 degrees below the line, so that it stays clear of the rain bars
	const minTemperature = Math.floor((Math.min(...temperatures) - 3) / 5) * 5;
	const intervals = Math.max(3, Math.ceil((Math.max(...temperatures) - minTemperature) / 5));
	const rainStep = Math.ceil(Math.max(12, ...hours.map((hour) => hour.rainFall)) / intervals);

	return {
		minTemperature,
		maxTemperature: minTemperature + intervals * 5,
		maxRain: rainStep * intervals,
		lines: Array.from({ length: intervals + 1 }, (_, index) => ({
			position: index / intervals,
			temperature: minTemperature + index * 5,
			rain: index * rainStep
		}))
	};
}
