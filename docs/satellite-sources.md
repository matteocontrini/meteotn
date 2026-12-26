# Satellite data sources

Reference for a possible satellite view on meteo.tn.it. All sources were checked on 26 December 2026, unless a line says "not tested". All times are UTC.

For radar and forecasts, see [Radar and nowcasting data sources](radar-and-nowcasting-sources.md).

## Summary

**Recommendation:** use the GeoColour layer of EUMETView.

| Source                                               | Data we get                      | Update  | Licence                           | Useful for us                 |
| ---------------------------------------------------- | -------------------------------- | ------- | --------------------------------- | ----------------------------- |
| [EUMETView, MTG](#eumetview)                         | Images, 0.5–1 km                 | 10 min  | CC BY 4.0, [to confirm](#licence) | **Yes**                       |
| [EUMETView, MSG rapid scan](#other-eumetview-layers) | Images, coarser                  | 5 min   | Same as above                     | No                            |
| [Meteotrentino videos](#meteotrentino-videos)        | MP4 video                        | ~10 min | Not found                         | No, use the original          |
| [DWD cloud top height](#dwd-cloud-top-height)        | Values, about 3 km               | 10 min  | CC BY 4.0                         | Only for a custom cloud layer |
| [DWD satellite image](#dwd-satellite-image)          | Images                           | 3 h     | CC BY 4.0                         | No, too infrequent            |
| [Protezione Civile (DPC)](#protezione-civile-dpc)    | Infrared, 1 km grid              | 5 min   | CC BY-SA                          | No, stopped on 21 December    |
| [EUMETSAT Data Store](#eumetsat-data-store)          | Raw data, about 880 MB per image | 10 min  | Licence needed for data under 1 h | No                            |

## Terms

- **MTG:** Meteosat Third Generation, the new satellite (MTG-I1, also called Meteosat-12).
- **MSG:** Meteosat Second Generation, the older satellites.
- **WMS:** a web service that returns a map image for a given area, time and size.
- **Nominal resolution:** the pixel size directly below the satellite. In Trentino the pixels are larger.

## EUMETView

Image service of EUMETSAT, the organisation that operates the Meteosat satellites. [Viewer](https://view.eumetsat.int/productviewer?v=default).

- **URL:** `https://view.eumetsat.int/geoserver/wms`
- **Account:** not needed
- **Projection:** EPSG:3857, the same as our map
- **Format:** JPEG or PNG. A WebP request returned an error.
- **CORS:** open
- **Update:** every 10 min
- **Delay:** the GeoColour image of 16:50 was not online at 16:59:54 and was online at 17:00:47. This is only one sample.
- **History:** GeoColour is listed from 23 September 2024. We don't need a job to save the images.
- **Limits:** we found no published request limit and no uptime guarantee

Example, for the full area of our map:

```
https://view.eumetsat.int/geoserver/wms?service=WMS&version=1.3.0&request=GetMap
  &layers=mtg_fd:rgb_geocolour&styles=&format=image/jpeg
  &crs=EPSG:3857&bbox=912820,5557000,1580700,6160000&width=960&height=867
  &time=2026-12-26T11:00:00Z
```

This request returned 82 kB by day and 96 kB by night, in about 0.2 s. One hour is 7 images, about 0.6 MB.

### Layers

| Layer                  | Day                                                    | Night                                                 |
| ---------------------- | ------------------------------------------------------ | ----------------------------------------------------- |
| `mtg_fd:rgb_geocolour` | Natural colours. Clouds and fog are clear.             | Low clouds and fog are blue. City lights are visible. |
| `mtg_fd:ir105_hrfi`    | High, cold clouds are bright. Fog is almost invisible. | Same as by day                                        |
| `mtg_fd:vis06_hrfi`    | The sharpest detail, but dark and grey                 | Black, because it needs sunlight                      |

**Use GeoColour.** It is the only one of the three that is easy to read both by day and by night.

- In winter, snow and clouds are both white by day. Animation helps, because clouds move.
- Clouds change from white to blue at night.
- Infrared is a possible second layer for storms, but it needs more contrast.

### Other EUMETView layers

- **MSG rapid scan** (`msg_rss:…`): every 5 min, but the pixels are visibly coarser
- **`mtg_fd:rgb_truecolour`:** similar to GeoColour by day, and slower to appear
- **`mtg_fd:li_afa`:** lightning, every 5 min. Not tested.
- **`msg_fes:clm` and `msg_fes:cth`:** cloud mask and cloud top height, every 15 min. Not tested.

### Missing images

A request for a time that is not available can return:

- **Error 502** (GeoColour, visible)
- **Status 200 with an XML error** (infrared). Check the `Content-Type` header.
- **Status 200 with the previous image.** This happened once: the infrared request for 16:50 returned the image of 16:40. Shortly after, the correct image was online.

The images have a 7-day cache header. Compare each new image with the previous one before we cache it.

We found no gaps and no repeated images in the 12 hours before 16:50, for GeoColour and infrared.

### Licence

Two EUMETSAT documents say different things:

- **[Data Policy](https://www-cdn.eumetsat.int/files/2026-01/45173%20-%20Data_Policy.pdf)** (amended 25 November 2025): "Advanced Image Products" are Core data (article 4), under CC BY 4.0 (article 5). The definition includes RGB images and single channels in Web Map Services.
- **[Website terms of use](https://www.eumetsat.int/node/110)** (17 January 2023): content is for personal and non-commercial use, "unless otherwise noted".

The Data Policy is newer and more specific, so it probably applies. Ask EUMETSAT to confirm.

Required credit (article 6): "Contains modified EUMETSAT Meteosat data 2026". Update the year.

## Other sources

### Meteotrentino videos

[Satellite page](https://www.meteotrentino.it/dati/meteo/satellite/).

- **URL:** `https://contenuti.meteotrentino.it/dati-meteo/meteosat/geo_color_TN.mp4` (1000×1000 px) and `geo_color_ALPI.mp4` (1920×1080 px)
- **Content:** 36 frames of the same GeoColour product. The text on the image says "MTG-I1" and "© EUMETSAT 2026".
- **CORS:** open
- **Delay:** the last frame in the file of 16:48 was from 16:20
- **Limits:** borders, time and logo are burned in. A video is hard to align with the map and with the time ruler.

### DWD cloud top height

- **URL:** `https://opendata.dwd.de/weather/satellite/clouds/CTH/CTHin{yyyymmddhhmm}nEU.nc.bz2`
- **Content:** height of the cloud top (m) and opacity (%), from the infrared channel of MTG
- **Format:** NetCDF, regular grid of 0.03° (about 3 km), 1601×933 points, about 0.8–0.9 MB compressed
- **Update:** every 10 min, about 22 min after the time of the image
- **History:** 48 hours
- **Licence:** [CC BY 4.0](https://www.dwd.de/EN/service/legal_notice/legal_notice.html)

Use it only if we want to draw the clouds ourselves. The detail is much lower than EUMETView.

### DWD satellite image

- **URL:** `https://brz-maps.dwd.de/geoserver/dwd/wms`, layer `dwd:Satellite_meteosat_1km_euat_rgb_day_hrv_and_night_ir108_3h`
- **CORS:** open
- **Limits:** only one image every 3 hours. The main host, `maps.dwd.de`, returned 502.

### Protezione Civile (DPC)

- **Product:** `IR_108`, with the same API as the [radar](radar-and-nowcasting-sources.md#protezione-civile-dpc)
- **Format:** GeoTIFF, 1200×1400 px, 1 km grid, from the older MSG satellites
- **Limit:** the last file is from 21 December 2026, 23:30. The radar products were up to date.

### EUMETSAT Data Store

[Data Store](https://data.eumetsat.int). Collection `EO:EUM:DAT:0665` has the high-resolution MTG data.

- **Size:** about 880 MB per image, for the full disc
- **Licence:** level 1 data less than 1 hour old needs a licence and can have a fee, except the images of each full hour
- **Limit:** we would have to make the images ourselves. EUMETView already does this.

### Sources without useful data

- **MeteoSwiss:** daily and monthly climate data. The area ends at 10.49° E.
- **NASA GIBS:** no Meteosat. Over Europe it has only polar satellites, with a few images per day.
- **RainViewer:** the satellite list in the API is empty
- **Bolzano, GeoSphere Austria, meteo.report:** we found no satellite images
- **Aeronautica Militare:** shows satellite images on [meteoam.it](https://www.meteoam.it), but we found no API and no licence for reuse. Images not tested.

## Open questions

- Does EUMETSAT confirm CC BY 4.0 for the EUMETView images?
- Does EUMETSAT have a request limit for EUMETView?
- How long is the usual delay? Measure it for one or two days.
