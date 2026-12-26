import type { LayerSpecification, Map } from 'maplibre-gl';

type PaintProperty = Parameters<Map['setPaintProperty']>[1];
type Colors = Partial<Record<PaintProperty, string>>;

const LAND = '#16282f';
const LAND_DETAIL = '#1d333c';
const FILLS: Record<string, string> = {
	park: '#1a2f36',
	water: '#0a161d',
	landcover_glacier: LAND_DETAIL,
	landcover_wood: '#1a2f36',
	landuse_residential: LAND_DETAIL,
	building: LAND_DETAIL
};

function getLineColor(id: string): string {
	if (id === 'waterway') return '#0f1f27';
	if (id.startsWith('boundary')) return '#6c8693';
	if (/casing|pier/.test(id)) return LAND;
	if (/motorway|major_inner/.test(id)) return '#3c5663';
	if (id.startsWith('railway')) return '#22363f';
	return '#2b434e';
}

function getTextColor(id: string): string {
	if (id.startsWith('water')) return '#7fa9c6';
	if (/^label_(city|town|village)/.test(id)) return '#e3edf1';
	return '#b4c6cf';
}

function getDarkColors({ id, type }: LayerSpecification): Colors {
	switch (type) {
		case 'background':
			return { 'background-color': LAND };
		case 'fill': {
			const color = FILLS[id] ?? LAND;
			return { 'fill-color': color, 'fill-outline-color': color };
		}
		case 'line':
			return { 'line-color': getLineColor(id) };
		case 'symbol':
			// Road numbers are on a white icon
			if (id.includes('shield')) return {};
			return { 'text-color': getTextColor(id), 'text-halo-color': '#0e1c24' };
		default:
			return {};
	}
}

/** Replace the colors of the OpenFreeMap Positron style, or restore them from `lightLayers` */
export function setMapTheme(map: Map, lightLayers: LayerSpecification[], isDark: boolean) {
	for (const layer of lightLayers) {
		const lightColors = (layer.paint ?? {}) as Colors;
		const darkColors = Object.entries(getDarkColors(layer)) as [PaintProperty, string][];
		for (const [property, color] of darkColors) {
			map.setPaintProperty(layer.id, property, isDark ? color : lightColors[property]);
		}
	}
}
