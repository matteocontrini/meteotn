import type { Town } from '#lib/types.ts';
import { createTownSlug } from '#lib/slug.ts';

const VALLEYS: Record<string, string[]> = {
	'Alta Valsugana e Piné': [
		'altopiano-della-vigolana',
		'baselga-di-pine',
		'bedollo',
		'calceranica-al-lago',
		'caldonazzo',
		'civezzano',
		'fierozzo',
		'fornace',
		'frassilongo',
		'levico-terme',
		'palu-del-fersina',
		'passo-redebus',
		'pergine-valsugana',
		'sant-orsola-terme',
		'tenna',
		'vignola-falesina'
	],
	'Altipiani Cimbri': ['folgaria', 'lavarone', 'luserna', 'passo-coe'],
	'Alto Garda e Ledro': [
		'arco',
		'drena',
		'dro',
		'ledro',
		'nago-torbole',
		'riva-del-garda',
		'tenno'
	],
	'Giudicarie e Valle del Chiese': [
		'bleggio-superiore',
		'bondone',
		'borgo-chiese',
		'borgo-lares',
		'castel-condino',
		'comano-terme',
		'fiave',
		'pieve-di-bono-prezzo',
		'san-lorenzo-dorsino',
		'sella-giudicarie',
		'stenico',
		'storo',
		'tione-di-trento',
		'tre-ville',
		'valdaone'
	],
	Paganella: ['andalo', 'cavedago', 'fai-della-paganella', 'molveno', 'spormaggiore'],
	'Piana Rotaliana': [
		'lavis',
		'mezzocorona',
		'mezzolombardo',
		'rovere-della-luna',
		'san-michele-all-adige',
		'terre-d-adige'
	],
	'Primiero e Vanoi': [
		'canal-san-bovo',
		'imer',
		'mezzano',
		'passo-rolle',
		'primiero-san-martino-di-castrozza',
		'sagron-mis',
		'san-martino-di-castrozza'
	],
	'Trento e dintorni': [
		'aldeno',
		'cimone',
		'garniga-terme',
		'trento',
		'trento-collina',
		'trento-monte-bondone'
	],
	'Val di Cembra': [
		'albiano',
		'altavalle',
		'cembra-lisignago',
		'giovo',
		'lona-lases',
		'segonzano',
		'sover'
	],
	'Val di Fassa': [
		'campitello-di-fassa',
		'canazei',
		'mazzin',
		'moena',
		'passo-di-costalunga',
		'passo-lusia',
		'passo-pordoi',
		'passo-san-pellegrino',
		'passo-sella',
		'san-giovanni-di-fassa',
		'soraga-di-fassa'
	],
	'Val di Fiemme': [
		'capriana',
		'castello-molina-di-fiemme',
		'cavalese',
		'panchia',
		'passo-di-lavaze',
		'predazzo',
		'tesero',
		'valfloriana',
		'ville-di-fiemme',
		'ziano-di-fiemme'
	],
	'Val di Non': [
		'amblar-don',
		'borgo-d-anaunia',
		'bresimo',
		'campodenno',
		'cavareno',
		'cis',
		'cles',
		'conta',
		'dambel',
		'denno',
		'livo',
		'novella',
		'passo-della-mendola',
		'predaia',
		'romeno',
		'ronzone',
		'ruffre-mendola',
		'rumo',
		'sanzeno',
		'sarnonico',
		'sfruz',
		'sporminore',
		'ton',
		'ville-d-anaunia'
	],
	'Val di Sole': [
		'caldes',
		'cavizzana',
		'commezzadura',
		'croviana',
		'dimaro-folgarida',
		'male',
		'mezzana',
		'ossana',
		'passo-del-tonale',
		'peio',
		'pellizzano',
		'rabbi',
		'terzolas',
		'vermiglio'
	],
	'Val Rendena': [
		'bocenago',
		'caderzone-terme',
		'carisolo',
		'giustino',
		'madonna-di-campiglio',
		'massimeno',
		'pelugo',
		'pinzolo',
		'porte-di-rendena',
		'spiazzo',
		'strembo'
	],
	Vallagarina: [
		'ala',
		'avio',
		'besenello',
		'brentonico',
		'calliano',
		'isera',
		'mori',
		'nogaredo',
		'nomi',
		'passo-pian-delle-fugazze',
		'pomarolo',
		'ronzo-chienis',
		'rovereto',
		'terragnolo',
		'trambileno',
		'vallarsa',
		'villa-lagarina',
		'volano'
	],
	'Valle dei Laghi': ['cavedine', 'madruzzo', 'vallelaghi'],
	'Valsugana e Tesino': [
		'bieno',
		'borgo-valsugana',
		'carzano',
		'castel-ivano',
		'castello-tesino',
		'castelnuovo',
		'cinte-tesino',
		'grigno',
		'novaledo',
		'ospedaletto',
		'passo-brocon',
		'passo-manghen',
		'pieve-tesino',
		'roncegno-terme',
		'ronchi-valsugana',
		'samone',
		'scurelle',
		'telve',
		'telve-di-sopra',
		'torcegno'
	]
};

/** Name of the group for the towns that are not in the list, for example after a merger */
const OTHER_TOWNS = 'Altre località';

export type Valley = { name: string; slug: string; towns: Town[] };

/** Group the towns by valley, in alphabetical order */
export function getValleys(towns: Town[]): Valley[] {
	const sorted = towns.toSorted((a, b) => a.name.localeCompare(b.name, 'it'));
	const listed = new Set(Object.values(VALLEYS).flat());

	return [
		...Object.entries(VALLEYS).map(([name, slugs]) => ({
			name,
			towns: sorted.filter(({ slug }) => slugs.includes(slug))
		})),
		{ name: OTHER_TOWNS, towns: sorted.filter(({ slug }) => !listed.has(slug)) }
	]
		.filter((valley) => valley.towns.length > 0)
		.map((valley) => ({ ...valley, slug: createTownSlug(valley.name) }));
}
