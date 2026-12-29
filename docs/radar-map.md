# Radar and forecast map

How the "Radar e previsione" map on the homepage and on the town page works, and why. For the data sources, see [Radar and nowcasting data sources](radar-and-nowcasting-sources.md).

## What it shows

One timeline with two parts:

|               | Radar             | Forecast                          |
| ------------- | ----------------- | --------------------------------- |
| **Source**    | Meteotrentino     | ICON-CH1 by MeteoSwiss            |
| **Period**    | The last hour     | The next 28–31 hours              |
| **Interval**  | 5 min             | 1 hour                            |
| **Value**     | Rain at that time | Average rain of the previous hour |
| **Pixels**    | 500 m             | 1 km                              |
| **Area**      | 240 × 240 km      | 480 × 480 km                      |
| **Animation** | 500 ms per image  | 500 ms per hour                   |

- The map starts from the latest radar image.
- The forecast starts from the first full hour after the latest radar image. The rain can change suddenly at that point, because the model doesn't start from our radar images.
- The forecast covers all the area where the user can move the map. A smaller area has a visible edge, and looks dry outside.
- If one of the two sources is not available, the map shows the other one, with the message "Previsione non disponibile" or "Radar non disponibile".

## Ruler

The distance between two images is always the same, for 5 min and for 1 hour. The forecast has blue marks. The label "adesso" is at the last radar image, where the forecast starts. At midnight, the label is the day of the week.

## Colours

The radar measures reflectivity (dBZ) and the model calculates rain (mm/h). To use the same colours, the server converts the forecast to dBZ with the Marshall-Palmer formula:

```
dBZ = 10 × log10(200 × rain^1.6)
```

The lowest value on the map, 7 dBZ, is about 0.1 mm/h.

## Server routes

- **`/radar/{time}`:** one radar image
- **`/rain-forecast`:** the reference time of the latest complete run. Cached for 5 min.
- **`/rain-forecast/{referenceTime}`:** all the hours of a run, in one file of about 0.8 MB. Cached for 24 hours, because a run never changes.

To create the file of a run, the server downloads 34 files from MeteoSwiss (78 MB), so the first request after a new run takes about 10 s. The radar is already visible in the meantime.

When MeteoSwiss is down, `/rain-forecast` returns the reference time of the last known run. The map can show the forecast only if the file is still in the Vercel CDN cache.

## Model grid

The points of the model are not in rows and columns. `src/lib/server/rain-forecast-grid.bin.gz` contains the nearest point for each pixel. To create it again, run `node scripts/create-rain-forecast-grid.ts`.

If MeteoSwiss changes the grid, `/rain-forecast/{referenceTime}` returns 502 and the log says "MeteoSwiss changed the grid of the model". Update the number of points in `scripts/create-rain-forecast-grid.ts`, run the script, then copy the new identifier that it prints to `GRID_ID` in `src/lib/server/rain-forecast.ts`.
