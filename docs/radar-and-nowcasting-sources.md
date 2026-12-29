# Radar and nowcasting data sources

Reference of the radar, nowcast and rain forecast data for Trentino. All sources were checked on 25 December 2026, unless a line gives another date or says "not checked".

## Summary

| Source                                                     | Type                  | Data we get                | Licence                               | Useful for us                                       |
| ---------------------------------------------------------- | --------------------- | -------------------------- | ------------------------------------- | --------------------------------------------------- |
| [Meteotrentino radar](#meteotrentino-radar)                | Radar                 | Values, 500 m, 5 min       | CC BY 4.0, [general notes](#licences) | **Yes, best radar data**                            |
| [Protezione Civile (DPC)](#protezione-civile-dpc)          | Radar                 | Values, 1 km, 5 min        | CC BY-SA                              | **Yes, clear licence**                              |
| [Bolzano radar](#bolzano-radar)                            | Radar                 | Values, 500 m, 5 min       | CC0                                   | **Yes, values in mm/h**                             |
| [MeteoSwiss radar](#meteoswiss-radar)                      | Radar                 | Values, 1 km, 5 min        | CC BY                                 | No, poor view of Trentino                           |
| [GeoSphere Austria nowcast](#geosphere-austria-nowcast)    | Nowcast, 3 h          | Values, 1 km, 15 min       | CC BY 4.0                             | Maybe, but its analysis misses rain                 |
| [Meteotrentino + FBK nowcast](#meteotrentino--fbk-nowcast) | Nowcast, 90 min       | MP4 video                  | Not found                             | Only if they give us the data                       |
| [MeteoSwiss INCA-CH](#meteoswiss-inca-ch)                  | Nowcast, 6 h          | On request only            | CC BY                                 | No, data not published                              |
| [ICON-D2 (DWD)](#icon-d2-dwd)                              | Forecast model, 48 h  | Values, about 2 km, 15 min | CC BY 4.0                             | Alternative to ICON-CH1: 15 min steps, longer range |
| [ICON-CH1 (MeteoSwiss)](#icon-ch1-meteoswiss)              | Forecast model, 33 h  | Values, 1 km, 1 h          | CC BY                                 | **Yes, same model as the local sites**              |
| [meteo.report widgets](#meteoreport-widgets)               | Radar and forecast    | Images                     | Reserved                              | No, use the original sources                        |
| [Bolzano maps](#bolzano-analysis-and-forecast-maps)        | Analysis and forecast | Values, 250 m, 1 h         | CC0                                   | No, use the original sources                        |
| [RainViewer](#rainviewer)                                  | Radar                 | Image tiles                | Personal use                          | No                                                  |

## Terms

- **Radar:** what falls now, or fell in the past.
- **Nowcast:** a forecast for the next 1–6 hours that starts from the latest radar images. New run every 5–15 minutes.
- **Forecast model:** a simulation of the atmosphere, for example ICON. New run every few hours. It can predict new storms, but often in the wrong place or at the wrong time.
- **dBZ:** radar reflectivity. Higher values mean more intense rain. It is not a rain amount.

## Radar

### Meteotrentino radar

The map on the [Meteotrentino homepage](https://www.meteotrentino.it/) loads these files.

- **Source:** Monte Macaion radar, combined with other radars, very likely MeteoSwiss and ARPA Veneto. See [Source radars](#source-radars).
- **URL:** `https://www.meteotrentino.it/radar/{minute}.tif`, where `minute` is 0, 5, 10 … 55
- **History:** only the last hour. Each file is overwritten one hour later. The `Last-Modified` header tells which hour a file belongs to.
- **Update:** every 5 min
- **Delay:** a file is online a few seconds after its time. The observation may be older. See [Possible 15 min offset](#possible-15-min-offset).
- **Format:** GeoTIFF, 480×480 px, 500 m, EPSG:32632, 1 byte per pixel, 233 kB
- **Bounds (EPSG:32632):** left 549487, bottom 5031290, right 789487, top 5271290
- **CORS:** open on GET requests. A HEAD request doesn't return the header.
- **Licence:** CC BY 4.0, from the [general notes](#licences)

**Values:** the pixel is an index, not only a colour. 255 means no data. The rest converts to reflectivity:

```
dBZ = value / 2 - 22
```

This formula is not documented. It comes from the colour palette in the file, which matches the dBZ legend in the Meteotrentino videos at 15, 20, 25, 30 and 35 dBZ.

#### Source radars

Checked on 27 December 2026. The [Meteotrentino radar page](https://www.meteotrentino.it/dati/radar/) describes its mosaic video as "Macaion + Meteosvizzera + ARPAVeneto". It doesn't mention the GeoTIFF files.

The files also contain other radars. Monte Macaion [covers a radius of 120 km](https://www.meteotrentino.it/dati/radar/radar-di-monte-macaion/), but the files show rain farther than 122 km from it:

| Area beyond 122 km | Meteotrentino               | Bolzano                     | Likely source |
| ------------------ | --------------------------- | --------------------------- | ------------- |
| South-west         | Rain in up to 17% of pixels | Rain in up to 17% of pixels | MeteoSwiss    |
| South-east         | Rain in up to 10% of pixels | No data in 76% of pixels    | ARPA Veneto   |

The files don't name their sources. The last column comes from the text on the page and the position of the rain.

#### Possible 15 min offset

**Not confirmed.** The observation may be 15 min older than the time of the file. The map on the Meteotrentino homepage uses the time of the file.

The hints, from images of 25 December 2026:

- **Publication:** two files were online 0 and 10 seconds after their time (measured on 26 December). This seems too fast for a new radar scan.
- **Meteotrentino video:** each frame has its time printed on it. The files of 10:50 and 11:10 match the frames of 10:35 and 10:55.
- **DPC (`VMI`), which uses the same Monte Macaion radar:** 11 of 12 files match the DPC image of 15 min before. The other one was a repeated image.
- **MeteoSwiss:** the western part of the image matches the MeteoSwiss image of 10 min before. MeteoSwiss may use the end of the scan as its time, and the others the start.

**Limits**

- Sometimes a file is an exact copy of the previous one.
- The videos show the _maximum_ reflectivity in the column of air, and the GeoTIFF is probably the same product. It can show rain that evaporates before it reaches the ground.
- A conversion to mm/h is only an estimate.

Other files, all with the map burned in:

- `https://radar.meteotrentino.it/radar/new_last_3h.mp4`: last 3 hours
- `https://radar.meteotrentino.it/radar/mosaicoG.gif`: used by the "Radar: previsione" page, but returns 404

### Protezione Civile (DPC)

National radar mosaic. [API documentation](https://dpc-radar.readthedocs.io/it/latest/api.html), [products and licence](https://dpc-radar.readthedocs.io/it/latest/).

- **Base URL:** `https://radar-api.protezionecivile.it`
- **Latest time:** `GET /findLastProductByType?type=SRI`
- **Download:** `POST /downloadProduct` with `{"productType": "SRI", "productDate": <epoch ms>}`. The answer contains a temporary link to the file (5 min).
- **Required header:** `Origin`. `https://meteo.tn.it` is accepted.
- **Format:** GeoTIFF, 1200×1400 px, 1 km, 32-bit values, 533 kB for all of Italy. Transverse Mercator projection centred on 42° N, 12.5° E.
- **Update:** every 5 min. The latest file was about 8 min old.
- **History:** a file from 10 days ago was still available
- **CORS:** open on the API, but not on the file itself. The download must go through our server.
- **Licence:** CC BY-SA. We must cite Radar-DPC and share derived works with the same licence.

| Product | Content                                                             |
| ------- | ------------------------------------------------------------------- |
| `SRI`   | Rain intensity at the ground, mm/h. Combines radar and rain gauges. |
| `VMI`   | Maximum reflectivity in the column of air, dBZ                      |
| `SRT1`  | Rain in the last hour, mm                                           |
| `POH`   | Probability of hail                                                 |

There are more products: rain totals up to 24 hours, temperature, clouds, and reflectivity at 10 heights. The platform also has lightning, updated every 10 min.

The API changed on 12 January 2026. Older examples on the web may not work.

### Bolzano radar

Checked on 27 December 2026. The map on the [Bolzano radar page](https://meteo.provincia.bz.it/it/radar-fulmini-e-satellite) loads these files.

- **Source:** Monte Macaion radar, combined with other radars, very likely the Swiss ones. See [Source radars](#source-radars). The geocatalogue record names only Monte Macaion.
- **Index:** `https://static-meteo.provincia.bz.it/raster-data/website/frames/timeseries-radar.json`
- **URL:** `https://static-meteo.provincia.bz.it/raster-data/website/frames/pastFrames/{product}/{yyyymmddHHMMSS}.tif`. The time is local time, not UTC.
- **Update:** every 5 min
- **Delay:** a file is online 4–5 min after its time
- **History:** the index lists the last 3 hours. A file from 9 hours before was still online, a file from 27 hours before was not.
- **Format:** GeoTIFF, 480×480 px, 500 m, EPSG:25832, 32-bit values for rain, about 40 kB. -9999 means no data.
- **Bounds (EPSG:25832):** left 549600, bottom 5031500, right 789600, top 5271500. Almost the same as the Meteotrentino radar.
- **CORS:** open
- **Licence:** CC0 for the [dataset](https://geonetwork1.civis.bz.it/geonetwork/srv/ita/catalog.search#/metadata/assapcbz:Meteorology:Measurements-RainfallIntensity). See [Licences](#licences).

| Product              | Content                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `rainfall_intensity` | Rain intensity, mm/h, in steps of 0.1                                      |
| `hail_probability`   | Probability of hail, %. The site says that it is in test.                  |
| `hail_size`          | Most probable hail size, cm. The site says that it is in test.             |
| `lightning_daily`    | Lightning, strikes per km², on a 2 km grid. The data comes from Meteorage. |

The same path with `.webp` returns a coloured image.

#### Older API

[Dataset page](https://data.civis.bz.it/dataset/bc7430a8-795c-41f6-9e62-9354e7d23823).

- **URL:** `https://api-weather.services.siag.it/api/v2/radar/weatherHD?lang=it&format=json`
- **Content:** links to 15 PNG images, 1000×1000 px, one every 5 min
- **CORS:** open
- **Licence:** CC0
- **Limits:** coloured images with borders, place names and the time burned in. The credit on the image is "meteo.provincia.bz.it - MeteoSvizzera".

#### WMS

The provincial geocatalogue publishes the same data as WMS layers, with a CC0 licence. The WMS server that the open data portal links to is an older one and no longer has these layers.

- **URL:** `https://geoservices10.civis.bz.it/geoserver/ows?service=WMS&version=1.3.0&request=GetCapabilities`
- **Radar layers:** `pczs-Meteorology:Measurements-RainfallIntensity`, `Measurements-HailProbability`, `Measurements-Hailsize`, `Measurements-LightningDaily`
- **Analysis and forecast layers:** `Measurements-TotalPrecipitationRate` and `Forecasts-TotalPrecipitationRate`, and the same for temperature, clouds and gusts
- **History:** 5 days for the radar, every 5 min. 7 days for the analysis, every hour.
- **Time:** the radar times end in `Z`, but they are local time. The layer at `15:00Z` has rain in exactly the same pixels as the GeoTIFF file of 15:00 local time.
- **Format:** coloured images, also as GeoTIFF. `GetFeatureInfo` returns the value of one point.
- **CORS:** open

### MeteoSwiss radar

[Documentation](https://opendatadocs.meteoswiss.ch/d-radar-data/d1-precipitation-radar-products).

- **URL:** `https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-radar-precip/items/{yyyymmdd}-ch`
- **Products:** `rzc` (rain intensity, mm/h) and `cpc` (rain in the last hour, combined with Swiss rain gauges)
- **Format:** HDF5, 710×640 px, 1 km, EPSG:2056, about 50 kB
- **Update:** every 5 min, about 1 min after the measurement
- **History:** 14 days
- **CORS:** open
- **Licence:** CC BY. Cite "Source: MeteoSwiss".
- **Limit:** the grid includes Trentino, but the radars see little of the rain here. See [Coverage test](#coverage-test).

## Nowcasting

### GeoSphere Austria nowcast

Based on INCA, which combines weather stations, remote sensing, forecast models and a detailed terrain model. [Dataset page](https://data.hub.geosphere.at/dataset/nowcast-v1-15min-1km).

- **Metadata:** `https://dataset.api.hub.geosphere.at/v1/grid/forecast/nowcast-v1-15min-1km/metadata`
- **Data:** `https://dataset.api.hub.geosphere.at/v1/grid/forecast/nowcast-v1-15min-1km?parameters=rr&bbox=45.6,10.3,46.6,12.0&output_format=netcdf`
- **Parameters:** rain (`rr`, mm in 15 min), precipitation type (`pt`), temperature, wind, gusts, humidity
- **Format:** NetCDF or GeoJSON, 1 km, EPSG:31287. The request above returns 91 kB in less than 1 s.
- **Steps:** 15 min, up to 3 hours ahead
- **Update:** every 15 min
- **History:** only the last 6 runs
- **Coverage:** 45.5–49.48° N, 8.1–17.74° E. Includes all of Trentino.
- **CORS:** open
- **Licence:** CC BY 4.0
- **Limits:** the quality of the nowcast in Trentino is not tested. The hourly analysis of the same system missed about half of the rain. See [Coverage test](#coverage-test).

### Meteotrentino + FBK nowcast

[Video page](https://www.meteotrentino.it/dati/radar/radar-moviola-nowcasting/), [description](https://www.meteotrentino.it/dati/radar/radar-moviola-nowcasting/radar-info-nowcasting/).

- **URL:** `https://radar.meteotrentino.it/radar/last_nowcasting.mp4`
- **Method:** deep learning model by Fondazione Bruno Kessler (FBK), trained on almost 10 years of data from the Monte Macaion radar
- **Time range:** the model calculates 90 min. The video shows 40 min of past images and 40 min of forecast, with the forecast time in red.
- **Update:** every 5 min
- **Area:** 120 km around Monte Macaion
- **Can do:** make existing storms move, grow and weaken
- **Can't do:** predict new storms
- **Limits:** the forecast is published only as a video, 1020×960 px, with the map burned in.

On 25 December 2026 the video had **no forecast**. Two versions, 25 minutes apart, contained only 12 past images. The reason is unknown.

### MeteoSwiss INCA-CH

[Documentation](https://opendatadocs.meteoswiss.ch/e-forecast-data/e1-short-term-forecast-data).

- **Content:** starts from the radar and moves gradually to ICON-CH1. 1 km, 5 min steps, up to 6 hours ahead.
- **Status:** the open data collection (`ch.meteoschweiz.ogd-nowcasting`) exists but contains no files. The data is available on request.
- **Future:** MeteoSwiss plans a new system for 2027–2028, with a different grid and different parameters.
- **Limit:** it depends on the same radars, so it may also miss rain in Trentino.

## Forecast models

These models are not nowcasts, because they don't start from the latest radar images.

### ICON-D2 (DWD)

- **URL:** `https://opendata.dwd.de/weather/nwp/v1/m/icon-d2/p/TOT_PREC/r/{run}/s/{step}.grib2`, for example run `2026-12-25T06%3A00` and step `PT001H15M`
- **Runs:** every 3 hours. The first files arrive about 45 min after the start of the run, the last after about 65 min.
- **Steps:** 15 min at the start of the run, up to 48 hours. The files contain the total since the start of the run, so subtract the previous step.
- **Format:** GRIB2, about 2 km, 250–590 kB per step
- **Grid:** triangular (542,040 points), not rows and columns. The coordinates are in the `CLAT` and `CLON` parameters.
- **CORS:** closed
- **Licence:** [CC BY 4.0](https://www.dwd.de/EN/service/legal_notice/legal_notice.html)

The older DWD path (`/weather/nwp/icon-d2/grib/`) returns 404.

### ICON-CH1 (MeteoSwiss)

[Documentation](https://opendatadocs.meteoswiss.ch/e-forecast-data/e2-e3-numerical-weather-forecasting-model).

- **URL:** `POST https://data.geo.admin.ch/api/stac/v1/search` with collection `ch.meteoschweiz.ogd-forecasting-icon-ch1`, `"forecast:variable": "TOT_PREC"` and `"forecast:perturbed": false`. The answer contains temporary links to the files.
- **Runs:** every 3 hours. The first files arrive about 85 min after the start of the run, the last after about 115 min.
- **Steps:** 1 hour, up to 33 hours. The files contain the total since the start of the run, so subtract the previous step.
- **Format:** GRIB2, about 1 km, 2.3 MB per step, 16-bit values without compression (`grid_simple`)
- **Grid:** triangular (1,147,980 points), not rows and columns. The coordinates are `tlon` and `tlat` in `horizontal_constants_icon-ch1-eps.grib2` (37 MB), in the [collection assets](https://data.geo.admin.ch/api/stac/v1/collections/ch.meteoschweiz.ogd-forecasting-icon-ch1/assets).
- **History:** 24 hours
- **Licence:** CC BY

### Other models

Meteotrentino [shows two more models](https://www.meteotrentino.it/previsioni/precipitazioni-orarie/), not checked as data sources:

- **ICON-2I** (Arpae for the national Protezione Civile): 2 km, every 3 hours
- **WRF** (University of Trento): 1 km, twice a day

## meteo.report widgets

The radar widget and the forecast widget both show coloured images, without values.

|            | Radar widget                                          | Forecast widget                                                                 |
| ---------- | ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Images** | `https://meteo.report/var/images/radar/{000–048}.png` | `https://meteo.report/var/images/models/tot_prec_01h/{id}.webp`                 |
| **Times**  | 4 hours, every 5 min. 048 is the latest.              | 33 hours, every hour. See `https://meteo.report/var/data/models/bulletin.json`. |
| **Size**   | 293×165 px                                            | 640×480 px                                                                      |
| **CORS**   | Closed                                                | Closed                                                                          |
| **Source** | Very likely INCA by GeoSphere Austria                 | ICON-CH1 by MeteoSwiss                                                          |

**How we know the source** (from the [public source code](https://gitlab.com/tinia-euregio)):

- **Forecast:** the code reads `icon-ch1-eps_meteo_trentino_control_precip1h.nc`. Meteotrentino describes the same widget as "Modello ICON CH".
- **Radar:** the code calls it "pseudoradar" and doesn't name the source. The input has 5-minute rain amounts in the Austrian Lambert projection, the same as the GeoSphere nowcast.

The radar images cover 45.634239–47.982° N, 9.584–13.766° E.

The radar widget may therefore miss rain in Trentino, like the GeoSphere analysis. We haven't compared the widget itself.

## Bolzano analysis and forecast maps

Checked on 27 December 2026. The [Bolzano map](https://meteo.provincia.bz.it/it/analisi-e-previsioni) shows the GeoSphere analysis for the past and ICON-CH1 by MeteoSwiss for the future.

- **Index:** `https://static-meteo.provincia.bz.it/raster-data/website/frames/timeseries-inca-icon.json`
- **URL:** `https://static-meteo.provincia.bz.it/raster-data/website/frames/{pastFrames|futureFrames}/{parameter}/{yyyymmddHHMMSS}.tif`, in local time. For rain, the time is the end of the hour.
- **Parameters:** `total_precipitation_rate` (mm/h), `total_cloud_cover` (%), `temperature` (°C), `wind_speed_gust` (km/h)
- **Times:** 24 hours in the past and 23 hours in the future, every hour
- **Format:** GeoTIFF, 1212×820 px, 250 m, EPSG:25832, up to 1.1 MB. The data is resampled from models with a grid of about 1 km, so the finer grid adds no detail.
- **CORS:** open
- **Licence:** CC0 for the [rain analysis](https://geonetwork1.civis.bz.it/geonetwork/srv/ita/catalog.search#/metadata/assapcbz:Meteorology:Measurements-TotalPrecipitationRate) and [rain forecast](https://geonetwork1.civis.bz.it/geonetwork/srv/ita/catalog.search#/metadata/assapcbz:Meteorology:Forecasts-TotalPrecipitationRate) datasets. See [Licences](#licences).
- **Limits:** 1-hour steps and no nowcast. The past hours come from the same system that missed about half of the rain in the [coverage test](#coverage-test).

**How we know the source**

- **Past:** the index calls it "Analisi Geosphere". The [record of the rain analysis](https://geonetwork1.civis.bz.it/geonetwork/srv/ita/catalog.search#/metadata/assapcbz:Meteorology:Measurements-TotalPrecipitationRate) says that GeoSphere Austria sends INCA data every hour. Over Trentino, the rain on 27 December has a correlation of 0.93 with the open hourly INCA analysis. The values are not identical, and we don't know why.
- **Future:** the index calls it "Previsione ICON". The [record of the rain forecast](https://geonetwork1.civis.bz.it/geonetwork/srv/ita/catalog.search#/metadata/assapcbz:Meteorology:Forecasts-TotalPrecipitationRate) says that MeteoSwiss sends ICON-CH1 data every 3 hours.
- **Check of the future rain:** for 4 hours of the 27 December 12:00 UTC run, the correlation with the Bolzano map is 0.99 for ICON-CH1 and 0.40 for ICON-D2. The Bolzano files were published about 2.5 hours after the start of the run.

## RainViewer

- The nowcast and all colour schemes except one [ended on 1 January 2026](https://rainviewer.com/api/transition-faq.html). The maximum zoom level is 7.
- The [API](https://www.rainviewer.com/api.html) is for personal and educational use only.

## Coverage test

Rain totals over Trentino in 30 hours, from 24 December 04:00 to 25 December 2026 09:00 UTC. The reference is the DPC 1-hour total (`SRT1`), which combines radar and rain gauges.

|                                                     | MeteoSwiss (`cpc`) | GeoSphere (hourly INCA analysis) |
| --------------------------------------------------- | ------------------ | -------------------------------- |
| Share of the DPC rain total                         | **7%**             | **47%**                          |
| Rain seen where DPC had more than 0.2 mm in an hour | 18%                | 64%                              |
| Western Trentino (west of 10.9° E)                  | 14%                | 21%                              |
| Centre                                              | 6%                 | 30%                              |
| Eastern Trentino (east of 11.3° E)                  | 1%                 | 86%                              |

**Time shift:** a wrong timestamp doesn't explain the missing rain. We moved the DPC time from -60 to +60 min in 30 min steps, for 27 of the 30 hours. The GeoSphere share stayed at 49–50%, and the best match was at 0 min, with -30 min almost equal. This test can't show shifts of a few minutes.

**Limits of this test**

- It covers only one winter event. Summer storms are taller, so distant radars may see them better.
- DPC is also an estimate, not the exact rain.
- For GeoSphere it tests the analysis of the past hours, not the nowcast.
- The area is a rectangle around Trentino. It starts at 45.75° N for MeteoSwiss and at 45.83° N for GeoSphere, because the hourly INCA dataset ends at 45.77° N.

## Licences

- **Meteotrentino:** the site links to the [legal notes of the Province](https://www.provincia.tn.it/Informative/Note-legali-e-crediti), which give the CC BY 4.0 licence to all the content, unless a page says otherwise. The notes don't name the radar. They exclude images from the databases of other organisations, and the radar files very likely contain [other radars](#source-radars) too. We didn't find the radar on [dati.trentino.it](https://dati.trentino.it).
- **Bolzano:** the geocatalogue gives a CC0 licence to the radar, hail, lightning, analysis and forecast datasets, which it publishes as [WMS](#wms). The older radar API is also CC0. The records don't mention the GeoTIFF files of the website, but the radar files contain the same data.
- **meteo.report:** the site says that data shared through the open data portals of the two provinces is CC BY 4.0, and that all other data is reserved.

Contacts: meteotrentino@provincia.tn.it for the Meteotrentino radar and the FBK nowcast, meteo@provinz.bz.it for the Bolzano files.

## Open questions

- How accurate are the GeoSphere nowcast, ICON-D2 and ICON-CH1 in Trentino?
- Will Meteotrentino allow the use of the radar files, and share the FBK nowcast? Must we also credit MeteoSwiss and ARPA Veneto?
- Does the CC0 licence of the Bolzano datasets also apply to the GeoTIFF files, and to the data from other radars?
