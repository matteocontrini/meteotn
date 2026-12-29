export type IconMappings = Record<string, { day: string; night: string; name: string }>;

export type DayForecast = {
	date: Date;
	skyCondition: string;
	temperatureMinimum: number;
	temperatureMaximum: number;
	rainFall: number;
};

export type HourlyForecast = {
	time: Date;
	temperature: number;
	skyCondition: string;
	rainProbability: number;
	rainFall: number;
	sunshineDuration: number;
	windSpeed: number;
	windGust: number;
	windDirection: number;
	snowLevel: number;
	freezingLevel: number;
};

export type Bulletin = {
	start: Date;
	end: Date;
	lastUpdate: Date;
	content: string;
};

export type DayData = {
	date: Date;
	dailyForecast: Omit<DayForecast, 'date'>;
	hourlyForecasts: HourlyForecast[];
	/** Null when the bulletins are not available, undefined when there is none for the day */
	bulletin?: Bulletin | null;
};

/**
 * Daily forecast of a town. The rain is missing on purpose, because the files with all towns
 * have different values from the file of each town.
 */
export type TownForecast = {
	skyCondition: string;
	temperatureMinimum: number;
	temperatureMaximum: number;
	freezingLevel: number;
};

/** Forecasts of all towns for one day. The date is a string, so that the value can be cached. */
export type ProvinceForecast = {
	date: string;
	towns: Record<string, TownForecast>;
};

export type NearbyVenue = {
	id: string;
	distance: number;
};

export type Town = {
	id: string;
	name: string;
	slug: string;
	elevation: number;
	latitude: number;
	longitude: number;
	nearbyTowns: NearbyVenue[];
};
