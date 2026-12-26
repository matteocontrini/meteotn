# Satellite map

How the satellite map on the town page works, and why. For the data source, see [Satellite data sources](satellite-sources.md).

## What it shows

- **Images:** GeoColour from EUMETView
- **Period:** the last 6 hours, one image every 10 min (37 images). The period ends at the latest available image, which is usually 20–30 min old.
- **Animation:** 250 ms for each image, about 9 s in total. The radar uses 500 ms, because it has fewer images.

The map starts from Europe, because a closer view doesn't show where the clouds come from.

|                          | Small map | Enlarged           |
| ------------------------ | --------- | ------------------ |
| Border of Trentino       | Thin      | Thick              |
| Name and dot of the town | No        | Yes                |
| Trento and other cities  | No        | From zoom level 5  |
| Move and zoom            | No        | Up to zoom level 6 |

Zoom level 6 is about the size of northern Italy. Closer images have no more detail.

See also [Trentino border](trentino-border.md).

## Areas

One image can't cover Europe and also be sharp at the highest zoom, so there are two areas. Both are 1200 px wide.

| Area     | Longitude   | Latitude        | Size of one image | All 37 images |
| -------- | ----------- | --------------- | ----------------- | ------------- |
| `europe` | 20° W–42° E | 32° N–60° N     | 166 kB            | 6.2 MB        |
| `alps`   | 2° E–20° E  | 40.5° N–50.5° N | 182 kB            | 6.7 MB        |

- The sizes are for night images. By day, `alps` images are smaller (123 kB), because there are no city lights. `europe` images have about the same size.
- At the highest zoom, `alps` images of 1500 px (267 kB) look the same as the ones of 1200 px.

## Loading

1. The page loads only the latest image of Europe.
2. The other images of Europe load when the user presses play, moves the ruler or enlarges the map. Until they are ready, the map shows the nearest available image.
3. The images of the Alps load from zoom level 4.4, above the images of Europe.

## Server route

`/satellite/{area}/{time}` downloads the image from EUMETView. It returns 404 in two cases:

- **EUMETView has not announced the image yet.** A request that is too early makes EUMETView store the wrong image. See [Missing images](satellite-sources.md#missing-images).
- **The image is the same as the previous one.**

Vercel caches the images for 9 hours, and the 404 responses for 30 seconds.
