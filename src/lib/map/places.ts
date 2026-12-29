import type { Town } from '#lib/types.ts';
import type {
	ExpressionSpecification,
	FilterSpecification,
	GeoJSONSource,
	GeoJSONSourceSpecification,
	LayerSpecification,
	Map
} from 'maplibre-gl';
import type { MapTheme } from './theme';
import trentino from './trentino.json';

type Kind = 'town' | 'trento';
type Place = { kind: Kind; name: string; coordinates: number[] };

const TRENTO: Place = { kind: 'trento', name: 'Trento', coordinates: [11.1257, 46.0664] };
const NAME: ExpressionSpecification = ['coalesce', ['get', 'name:it'], ['get', 'name']];

const COLORS: Record<MapTheme, { border: string; text: string; halo: string }> = {
	light: { border: '#12303d', text: '#12303d', halo: '#ffffff' },
	dark: { border: '#e3edf1', text: '#ffffff', halo: '#0b1820' },
	satellite: { border: '#ffd23f', text: '#ffffff', halo: '#0b1820' }
};

/** Draw the border of Trentino. See docs/trentino-border.md */
export function addBorder(map: Map, beforeId: string) {
	map.addSource('trentino', {
		type: 'geojson',
		data: trentino as GeoJSONSourceSpecification['data']
	});
	const layers = [
		{ id: 'trentino-halo', opacity: 0.7 },
		{ id: 'trentino-border', opacity: 1 }
	];
	for (const { id, opacity } of layers) {
		map.addLayer(
			{
				id,
				type: 'line',
				source: 'trentino',
				layout: { 'line-join': 'round' },
				paint: { 'line-opacity': opacity }
			},
			beforeId
		);
	}
}

/** Add the names of the town and of Trento. Trento is hidden below `trentoMinZoom`. */
export function addPlaces(map: Map, trentoMinZoom: number) {
	map.addSource('places', {
		type: 'geojson',
		data: { type: 'FeatureCollection', features: [] }
	});
	// The last layer has priority when two names overlap
	addPlace(map, 'trento', { minzoom: trentoMinZoom, radius: 3, textSize: 14 });
	addPlace(map, 'town', { minzoom: 0, radius: 4.5, textSize: 16 });
}

function addPlace(
	map: Map,
	kind: Kind,
	{ minzoom, radius, textSize }: { minzoom: number; radius: number; textSize: number }
) {
	const filter: FilterSpecification = ['==', ['get', 'kind'], kind];
	map.addLayer({
		id: `${kind}-dot`,
		type: 'circle',
		source: 'places',
		minzoom,
		filter,
		paint: {
			'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 2, 6, radius],
			'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 4, 1, 6, 2]
		}
	});
	map.addLayer({
		id: `${kind}-name`,
		type: 'symbol',
		source: 'places',
		minzoom,
		filter,
		layout: {
			'text-field': ['get', 'name'],
			'text-font': ['Noto Sans Bold'],
			'text-size': textSize,
			'text-max-width': 20,
			'text-variable-anchor': kind === 'town' ? ['left'] : ['left', 'bottom', 'top'],
			'text-radial-offset': 0.8,
			'text-allow-overlap': kind === 'town'
		},
		paint: { 'text-halo-width': 1.5 }
	});
}

/** Show the name of the town, and remove the same names from the other labels */
export function setPlaces(map: Map, layers: LayerSpecification[], town: Town) {
	const places: Place[] = [
		{
			kind: 'town',
			name: town.name,
			coordinates: [town.longitude, town.latitude]
		}
	];
	if (town.name !== TRENTO.name) places.push(TRENTO);

	map.getSource<GeoJSONSource>('places')?.setData({
		type: 'FeatureCollection',
		features: places.map(({ kind, name, coordinates }) => ({
			type: 'Feature',
			properties: { kind, name },
			geometry: { type: 'Point', coordinates }
		}))
	});

	const names = places.map(({ name }) => name);
	for (const layer of layers) {
		if (!/^label_(city|town|village|other)/.test(layer.id) || !('filter' in layer)) continue;
		map.setFilter(layer.id, [
			'all',
			layer.filter,
			['!', ['in', NAME, ['literal', names]]]
		] as FilterSpecification);
	}
}

/** Show the places and a thick border, or only a thin border */
export function setPlacesVisible(map: Map, isVisible: boolean) {
	map.setPaintProperty('trentino-border', 'line-width', isVisible ? 2.25 : 1.25);
	map.setPaintProperty('trentino-halo', 'line-width', isVisible ? 4.5 : 2.5);
	for (const id of ['town-dot', 'town-name', 'trento-dot', 'trento-name']) {
		map.setLayoutProperty(id, 'visibility', isVisible ? 'visible' : 'none');
	}
}

export function setPlacesTheme(map: Map, theme: MapTheme) {
	const { border, text, halo } = COLORS[theme];
	map.setPaintProperty('trentino-border', 'line-color', border);
	map.setPaintProperty('trentino-halo', 'line-color', halo);
	for (const kind of ['town', 'trento'] satisfies Kind[]) {
		map.setPaintProperty(`${kind}-dot`, 'circle-color', text);
		map.setPaintProperty(`${kind}-dot`, 'circle-stroke-color', halo);
		map.setPaintProperty(`${kind}-name`, 'text-color', text);
		map.setPaintProperty(`${kind}-name`, 'text-halo-color', halo);
	}
}
