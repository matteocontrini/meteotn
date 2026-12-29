import { ALERT_LEVELS, type Alert, type AlertLevel } from '#lib/alerts.ts';
import { cached } from '#lib/server/cache.ts';

const URL = 'https://www.meteotrentino.it/wp-content/uploads/jsonfiles/allerte.json';
const TIMEOUT = 2000;
const MINUTE = 60;
const MAX_FILE_AGE = 30 * MINUTE * 1000;
const NO_ALERT = 'Nessuna allerta in corso.';

const EVENT_LEVELS: Record<string, AlertLevel | undefined> = {
	Giallo: 'gialla',
	Arancio: 'arancione',
	Rosso: 'rossa'
};

type ApiAlert = {
	event: string;
	headline: string | null;
	description: string;
};

function toText(html: string): string {
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

function parseAlert({ event, headline, description }: ApiAlert): Alert {
	const level = EVENT_LEVELS[event];
	return {
		level,
		title: headline ? toText(headline) : `Allerta ${level ?? 'in corso'}`,
		text: toText(description ?? '')
	};
}

/**
 * Download the alerts in progress, from the highest level. See docs/alert-sources.md.
 * Read the file like the Meteotrentino site, which uses only the description to find an alert.
 */
async function fetchAlerts(): Promise<Alert[]> {
	const response = await fetch(URL, { signal: AbortSignal.timeout(TIMEOUT) });
	if (!response.ok) throw new Error(`Meteotrentino returned ${response.status}`);
	const lastModified = Date.parse(response.headers.get('last-modified') ?? '');
	if (!(Date.now() - lastModified < MAX_FILE_AGE)) throw new Error('The alert file is old');

	const { info }: { info: ApiAlert | ApiAlert[] } = await response.json();
	const entries = Array.isArray(info) ? info : [info];
	if (entries.length === 0) throw new Error('The alert file is empty');

	const getRank = ({ level }: Alert) => (level ? ALERT_LEVELS.indexOf(level) : -1);
	return entries
		.filter(({ description }) => description !== NO_ALERT)
		.map(parseAlert)
		.sort((a, b) => getRank(b) - getRank(a));
}

export const getAlerts = cached('alerts', fetchAlerts, {
	refreshAfter: 10 * MINUTE,
	expireAfter: 3 * 60 * MINUTE,
	waitForRefresh: true
});
