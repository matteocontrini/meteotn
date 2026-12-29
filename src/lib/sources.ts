export interface SourceLink {
	name: string;
	url: string;
}

export const METEO_TRENTINO_RADAR: SourceLink = {
	name: 'Meteo Trentino',
	url: 'https://www.meteotrentino.it/dati/radar/'
};

export const METEO_SWISS: SourceLink = {
	name: 'MeteoSvizzera',
	url: 'https://www.meteosvizzera.admin.ch/tempo/sistemi-di-allerta-e-previsione/sistema-di-previsione-numerica-icon.html'
};

export const OPEN_FREE_MAP: SourceLink = {
	name: 'OpenFreeMap',
	url: 'https://openfreemap.org'
};

export const OPEN_MAP_TILES: SourceLink = {
	name: 'OpenMapTiles',
	url: 'https://openmaptiles.org/'
};

export const OPEN_STREET_MAP: SourceLink = {
	name: 'OpenStreetMap',
	url: 'https://www.openstreetmap.org/copyright'
};

export const ISTAT: SourceLink = {
	name: 'ISTAT',
	// The page always has the latest boundaries, not only those of 2018
	url: 'https://www.istat.it/notizia/confini-delle-unita-amministrative-a-fini-statistici-al-1-gennaio-2018-2/'
};

/** Get the credit that EUMETSAT requires, with the current year */
export function getEumetsat(): SourceLink {
	return {
		name: `Dati EUMETSAT Meteosat ${new Date().getFullYear()}`,
		url: 'https://view.eumetsat.int/productviewer?v=mtg_fd:rgb_geocolour'
	};
}
