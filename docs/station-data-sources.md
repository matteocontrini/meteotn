# Station data sources

Reference for the current measurements of the weather stations in Trentino. All sources were checked on 27 December 2026, unless a line says "not tested".

For the other sources, see [Alert data sources](alert-sources.md), [Radar and nowcasting data sources](radar-and-nowcasting-sources.md) and [Satellite data sources](satellite-sources.md).

## Summary

**Recommendation:** use the `latest.json` file of the Meteotrentino archive.

| Source                                          | Data we get                       | Update | Licence                    | Useful for us    |
| ----------------------------------------------- | --------------------------------- | ------ | -------------------------- | ---------------- |
| [Meteotrentino archive](#meteotrentino-archive) | 110 stations in one JSON file     | 5 min  | **CC BY 4.0**              | **Yes**          |
| [dati.meteotrentino.it](#datimeteotrentinoit)   | One XML response for each station | 15 min | CC BY 4.0                  | Only as a backup |
| [TINIA / meteo.report](#tinia--meteoreport)     | All stations in one JSON file     | 30 min | Not clear for measurements | No               |

## Meteotrentino archive

[Site](https://archivio.meteotrentino.it/share/) with the historical and real-time data of the Meteotrentino stations. The site reads static files, and we can read the same files.

- **Latest values:** `https://archivio.meteotrentino.it/share/live/latest.json`, 71 kB (5 kB compressed). The last value of each station and variable.
- **One station:** `https://archivio.meteotrentino.it/share/live/{code}.json`, 60 kB for Trento (Roncafort). The last 48 hours.
- **Stations:** `https://archivio.meteotrentino.it/share/catalog/stations.json`, GeoJSON with code, name, position and altitude. It has 207 stations, also old ones.
- **Variables:** `https://archivio.meteotrentino.it/share/catalog/variables.json`
- **Guide:** `https://archivio.meteotrentino.it/share/catalog/README.txt`
- **CORS:** no header, so the request must go through our server
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it), stated on the site and in the guide
- **Credit:** "Provincia Autonoma di Trento - Meteotrentino, Archivio Dati, https://archivio.meteotrentino.it/share/"

### Format of latest.json

```json
{
	"generated_at": "2026-12-27T10:57:02+00:00",
	"window_hours": 48,
	"stations": {
		"T0135": {
			"400.00": [1798368300000, 3.6, 145],
			"10.00:1h": [1798368300000, 0.0, 12, 12]
		}
	}
}
```

- **Variables:** time (Unix time in milliseconds), value, quality code
- **Rain totals:** time, value, number of readings, number of expected readings. The archive site hides a total with less than 75% of the readings.

| Code                                     | Variable                        | Unit | Stations |
| ---------------------------------------- | ------------------------------- | ---- | -------- |
| `400.00`                                 | Air temperature, instant value  | °C   | 108      |
| `400.02`                                 | Air temperature, 15-minute mean | °C   | 108      |
| `10.00:1h`, `:3h`, `:6h`, `:24h`, `:day` | Rain total                      | mm   | 101–103  |
| `515.00`                                 | Wind speed, mean                | m/s  | 47       |
| `515.16`                                 | Wind gust                       | m/s  | 47       |
| `500.00`                                 | Wind direction                  | °    | 43       |
| `430.00`                                 | Relative humidity               | %    | 43       |
| `550.00`                                 | Pressure                        | hPa  | 48       |
| `18.02`                                  | Snow height                     | cm   | 32       |

### Limits

- **Age:** most temperatures were 25 minutes old, and some 10 minutes. The file is new every 5 minutes, but a temperature reading covers 15 minutes.
- **Late stations:** 2 of the 108 stations had an old temperature (about 2 and 20 hours). Check the time of each value, not only `generated_at`.
- **Quality:** code `145` means that the value is not validated. This is normal for recent data.
- **Missing values:** codes `151` and `255` mean "missing", but the value is `0.0`. Ignore these values, otherwise they look like a real 0.
- **Estimated values:** codes that end in `.70`, `.75`, `.76` and `.86` contain values from a statistical model. They are not measurements.
- **Time zone:** `latest.json` uses Unix time. The other files of the archive use UTC+1 all year.

## dati.meteotrentino.it

Web service of Meteotrentino, listed on [dati.trentino.it](https://dati.trentino.it/dataset/dati-recenti-delle-stazioni-meteo).

- **Last value:** `https://dati.meteotrentino.it/service.asmx/ultimaInfoStazione?codice=T0135`. Temperature and rain, small XML.
- **Recent values:** `https://dati.meteotrentino.it/service.asmx/getLastDataOfMeteoStation?codice=T0135`. All values since midnight of the previous day.
- **Stations:** `https://dati.meteotrentino.it/service.asmx/getListOfMeteoStations`, with the same codes as the archive
- **Licence:** CC BY 4.0

It needs one request for each station. For Trento (Roncafort) the last value was equal to the 15-minute mean of the archive (`400.02`), not to the instant value.

## TINIA / meteo.report

- **Times:** `https://meteo.report/var/data/observations/bulletin.json`
- **All stations:** `https://meteo.report/var/data/observations/{id}.json`, with the `id` of the time
- **One station:** `https://meteo.report/var/data/observations/{station}.json`, the last 7 days
- **Content:** temperature, rain, wind, humidity and pressure. 115 stations are in Trentino.

**Licence:** [meteo.report](https://meteo.report/it/observations/) says that CC BY 4.0 applies to the data shared through the open data portals of the provinces, and that all other data is reserved. On dati.trentino.it we found only the TINIA forecasts, not the measurements.

The measurements are also older, because each file covers 30 minutes.

## Station for each town

A forecast town has no station code.

We tested one rule: for each of the 184 towns, take the station with the lowest `distance in km + altitude difference in m / 50`. Only stations with a recent temperature are included.

| Maximum distance and altitude difference | Towns with a station |
| ---------------------------------------- | -------------------- |
| 5 km, 100 m                              | 112                  |
| 5 km, 200 m                              | 124                  |
| **8 km, 200 m**                          | **157**              |
| 10 km, 300 m                             | 173                  |

Examples:

| Town              | Station                         | Distance | Altitude difference |
| ----------------- | ------------------------------- | -------- | ------------------- |
| Trento            | Trento (Liceo Galilei), `T0454` | 1.5 km   | +61 m               |
| Rovereto          | Rovereto, `T0147`               | 1.0 km   | −1 m                |
| Pergine Valsugana | Pergine Valsugana, `T0409`      | 0.2 km   | +16 m               |
| Riva del Garda    | Torbole (Belvedere), `T0193`    | 3.4 km   | +17 m               |
| Canazei           | Canazei (Gries), `T0437`        | 0.6 km   | 0 m                 |

Trento also has Trento (Roncafort), `T0135`: farther, but at the same altitude as the town.

Towns with no station within 8 km and 200 m: Andalo, Avio, Bondone, Cavedine, Cimone, Dambel, Fai della Paganella, Fiavé, Fierozzo, Garniga Terme, Madonna di Campiglio, Madruzzo, Palù del Fersina, Passo Coe, Passo Pian delle Fugazze, Passo Redebus, Passo di Lavazè, Peio, Predaia, Ronzo-Chienis, Roveré della Luna, Sover, Telve di Sopra, Trambileno, Valfloriana, Vermiglio, Ville di Fiemme.

Some of them are near a limit: Dambel, Fierozzo and Valfloriana are over 200 m by 7 m or less.
