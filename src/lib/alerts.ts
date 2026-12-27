/** Page with the alerts in progress and the archive */
export const ALERTS_URL =
	'https://www.meteotrentino.it/contatti-e-informazioni/sistema-di-allerta-provinciale/';

/** Alert levels, from the lowest to the highest */
export const ALERT_LEVELS = ['gialla', 'arancione', 'rossa'] as const;

export type AlertLevel = (typeof ALERT_LEVELS)[number];

export type Alert = {
	/** Undefined when the source has an unknown level */
	level?: AlertLevel;
	title: string;
	text: string;
};
