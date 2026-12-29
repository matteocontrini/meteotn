/** Download a JSON file. The timeout is in milliseconds. */
export async function fetchJson<T>(url: string, timeout: number): Promise<T> {
	const response = await fetch(url, { signal: AbortSignal.timeout(timeout) });
	if (!response.ok) throw new Error(`${url} returned ${response.status}`);
	return response.json();
}
