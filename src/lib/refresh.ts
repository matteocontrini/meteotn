import { invalidateAll } from '$app/navigation';

const REFRESH_INTERVAL = 15 * 60 * 1000;

/** Load the page data again every 15 minutes and when the user comes back to the page */
export function startRefresh(): () => void {
	const refresh = () => void invalidateAll();
	const interval = window.setInterval(refresh, REFRESH_INTERVAL);
	window.addEventListener('focus', refresh);

	return () => {
		window.clearInterval(interval);
		window.removeEventListener('focus', refresh);
	};
}
