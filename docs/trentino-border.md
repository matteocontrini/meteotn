# Trentino border

The radar and satellite maps draw the border from `src/lib/map/trentino.json`. The file is part of the map code, so the site makes no requests to ISTAT. The relief images of the homepage contain the same border: after a change, run `node scripts/create-relief.ts` too.

## Source

- **Data:** [ISTAT administrative boundaries](https://www.istat.it/notizia/confini-delle-unita-amministrative-a-fini-statistici-al-1-gennaio-2018-2/), 1 January 2026, generalised version
- **Layer:** `ProvCM01012026_g_WGS84`, province of Trento, EPSG:32632
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it), from the [ISTAT legal notes](https://www.istat.it/note-legali/). We must credit ISTAT and say that we changed the data.
- **Changes:** we simplified the border and converted it to longitude and latitude

## Create the file again

```
node scripts/create-trentino-border.ts
```

The script needs the `unzip` command. It downloads the ISTAT archive (10 MB), simplifies the border and overwrites the JSON file. It also prints the area and the table below.

The border almost never changes. To use the boundaries of another year, change `YEAR` in the script.

## Simplification

We use **50 m**. The tolerance is the highest distance between the original border and the simplified one.

| Tolerance | Points  | Size      | Compressed |
| --------- | ------- | --------- | ---------- |
| None      | 2,082   | 37.1 kB   | 9.6 kB     |
| **50 m**  | **670** | **12 kB** | **3.6 kB** |
| 100 m     | 497     | 8.9 kB    | 2.7 kB     |
| 200 m     | 362     | 6.5 kB    | 2.0 kB     |

- 50 m is about 2 pixels at the highest zoom of the radar map, and less than one pixel at the initial zoom.
- Coordinates have 4 decimals (about 10 m), so the real distance can be a few meters higher.
- The area is 6,207 km², before and after the simplification.

## Other sources

The [meteo.report source code](https://gitlab.com/tinia-euregio/tinia-website) has the mountain zones of Trentino (`data/mountain_subregions.json`), and together they give the same border. We don't use them, because that project has the AGPL-3.0 licence.
