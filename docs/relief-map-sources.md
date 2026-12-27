# Relief map sources

Reference for maps that show the relief of Trentino. All sources were checked on 27 December 2026, unless a line says "not tested".

For the border of the province, see [Trentino border](trentino-border.md).

## Summary

There are two types of source: map tiles that are ready to use, and elevation data to draw our own relief.

| Source                                            | Type            | Resolution | Licence                             | Labels in the image |
| ------------------------------------------------- | --------------- | ---------- | ----------------------------------- | ------------------- |
| [avalanche.report](#avalanchereport--meteoreport) | Map tiles       | Zoom 5–12  | CC BY 4.0, [with a doubt](#licence) | **Yes**             |
| [Terrain Tiles (AWS)](#terrain-tiles-aws)         | Elevation tiles | About 30 m | Free, with credit                   | No                  |
| [Sonny](#sonny)                                   | Elevation files | 20 m       | CC BY 4.0                           | No                  |
| [TINITALY](#tinitaly)                             | Elevation files | 10 m       | CC BY 4.0                           | No                  |
| [Copernicus DEM](#copernicus-dem)                 | Elevation files | 30 m       | Free, with a long credit            | No                  |
| [Provincial LIDAR](#provincial-lidar)             | Elevation files | 1–2 m      | CC BY 4.0                           | No                  |

**Recommendation:** use Terrain Tiles for a map of the whole province. They need no large download, and the detail is enough at that scale. For a closer view, use Sonny or TINITALY.

The avalanche.report tiles are good as a complete map, but we can't remove the labels or change the colours of single elements.

## Terms

- **DTM:** digital terrain model, the ground without buildings and trees.
- **DSM:** digital surface model, with buildings and trees.
- **Hillshade:** an image with light and shadow, calculated from elevation data.

## avalanche.report / meteo.report

The avalanche service of the Euregio makes this grey map. meteo.report uses the same images.

- **Tiles:** `https://extra.avalanche.report/tms/{z}/{x}/{y}.webp`. `https://static.avalanche.report/tms/…` redirects to it.
- **Copy on meteo.report:** `https://meteo.report/tms/{z}/{x}/{y}.webp`. The files are from 2021. Same size as the others at zoom 9, 10 and 11, but no zoom 12.
- **One file:** `https://avalanche.report/albina-basemap.pmtiles`, 1.7 GB, zoom 5–12. PMTiles is one archive with all the tiles, and the browser reads only the parts that it needs.
- **Format:** WebP, 256 × 256 pixels, normal XYZ numbers (not the inverted `y` of TMS)
- **CORS:** open on `extra.avalanche.report`. No header on the PMTiles file.
- **Source project:** [albina-base-map](https://gitlab.com/albina-euregio/albina-base-map), a QGIS project. The tiles are also in [albina-tms](https://gitlab.com/albina-euregio/albina-tms).

**Content:** hillshade, main roads, rivers, lakes, borders, towns, peaks and names of mountain groups. At zoom 9, town names in South Tyrol are in German and Italian.

avalanche.report uses these tiles up to zoom 10, and OpenTopoMap for closer views.

### Licence

- **avalanche.report** credits the map to Sonny, EU-DEM and avalanche.report, all with CC BY 4.0.
- **meteo.report** credits it as "CC BY avalanche.report".
- **The repositories** have a GPL-3.0 licence file. The README says that roads, towns and peaks come from OpenStreetMap (ODbL).

The sites and the repositories don't agree, and the credit on avalanche.report doesn't include OpenStreetMap.

### Limits

- Labels, roads and borders are part of the image.
- There is only a light version.
- The black and white design has strong contrast, so it competes with content on top of it.

## Terrain Tiles (AWS)

[Public dataset](https://registry.opendata.aws/terrain-tiles/) with elevation tiles for the whole world, made by Mapzen (Tilezen).

- **URL:** `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`
- **Format:** PNG, 256 × 256 pixels. The colour contains the elevation in metres: `red × 256 + green + blue / 256 − 32768`.
- **Source in Trentino:** EU-DEM. We read it in the `x-amz-meta-x-imagery-sources` header of one tile at zoom 10.
- **CORS:** open
- **MapLibre:** can read this format (`raster-dem` source with `encoding: "terrarium"`) and draw a hillshade in the browser. Not tested.

Size of a pixel in Trentino, and tiles that cover the province:

| Zoom | Pixel | Tiles |
| ---- | ----- | ----- |
| 9    | 212 m | 8     |
| 10   | 106 m | 24    |
| 11   | 53 m  | 80    |

**Credit:** the [attribution page](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) asks for the credit of each source. For Europe: "Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers".

**Tested:** we made a hillshade of the province from the tiles at zoom 10. Valleys and mountain groups are easy to recognise.

## Sonny

[Terrain models of Europe](https://sonny.4lima.de/), made from the open data of each country. avalanche.report uses the model of Italy.

- **Resolution:** 1 arc second, 3 arc seconds, 20 m or 50 m
- **Type:** DTM
- **Licence:** CC BY 4.0. Credit "Sonny" and link to the site.
- **Access:** download by hand, one file for each country. Not tested.

## TINITALY

[Terrain model of Italy](https://tinitaly.pi.ingv.it/) by INGV, version 1.1 of 2023.

- **Resolution:** 10 m
- **Format:** GeoTIFF, UTM zone 32
- **Licence:** CC BY 4.0. The site gives the scientific citation to use.
- **Access:** download from the site, divided by area. Not tested.

## Copernicus DEM

[Public dataset](https://registry.opendata.aws/copernicus-dem/) of ESA, also on AWS.

- **Resolution:** 30 m (GLO-30)
- **Type:** DSM, so forests and buildings are included
- **Format:** GeoTIFF, one file for each degree, about 43 MB. Example: `https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N46_00_E011_00_DEM/Copernicus_DSM_COG_10_N46_00_E011_00_DEM.tif`
- **Tiles for Trentino:** 4 (N45 and N46, E010 and E011)
- **Licence:** free. For changed data, the credit is: "produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved".

## Provincial LIDAR

[Dataset of the Province](https://dati.trentino.it/dataset/lidar-rilievo-2006-2007-2008-link-al-servizio-di-download), measured from 2006 to 2008.

- **Resolution:** 1 m or 2 m, depending on the area
- **Type:** DTM and DSM
- **Format:** ASCII grid
- **Licence:** CC BY 4.0
- **Access:** from a [web map](https://siat.provincia.tn.it/stem/), without a direct link. Not tested.

The detail is much higher than a map of the province needs. The survey is only for Trentino, so another source is necessary for the relief around it.
