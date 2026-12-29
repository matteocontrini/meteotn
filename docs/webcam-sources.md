# Webcam sources

Reference for the webcams in Trentino. All sources were checked on 28 December 2026, unless a line says "not tested".

For the other sources, see [Station data sources](station-data-sources.md), [Alert data sources](alert-sources.md), [Radar and nowcasting data sources](radar-and-nowcasting-sources.md) and [Satellite data sources](satellite-sources.md).

## Summary

**Recommendation:** combine the road webcams, Meteotrentino and A22. The road webcams need permission for automatic access, see [Open questions](#open-questions).

| Source                                | Webcams in Trentino          | Update              | Licence                                  | Useful for us                             |
| ------------------------------------- | ---------------------------- | ------------------- | ---------------------------------------- | ----------------------------------------- |
| [Road webcams](#road-webcams)         | 110, of which 87 live        | 1–3 min             | Not stated, we assume CC BY 4.0          | **Yes**, after we get access              |
| [Meteotrentino](#meteotrentino)       | 11, of which 10 usable       | 15 min or 1 h       | CC BY 4.0, general notes                 | **Yes**                                   |
| [A22](#a22)                           | 3                            | Minutes             | CC0 for the record, not clear for images | **Yes**                                   |
| [Visit Trentino](#visit-trentino)     | 29 checked, of which 21 live | 10 min to 1 h       | Personal and non-commercial use only     | No, unless they give permission           |
| [meteo.report](#tinia--meteoreport)   | 38, all from other sites     | —                   | Reserved                                 | No, it only links to the sources above    |
| [Open Data Hub](#open-data-hub)       | About 78 active              | Depends on the site | CC0 for the record, not clear for images | Only for the positions of the A22 webcams |
| [Windy](#windy)                       | Not tested                   | Not tested          | Free with a key, a credit and a link     | Fallback                                  |
| [Commercial sites](#commercial-sites) | —                            | —                   | Reserved                                 | No                                        |

dati.trentino.it has no webcam dataset: a search for "webcam" returns 0 results.

## Provincial sources

### Licence

The [legal notes of the Province](https://www.provincia.tn.it/Informative/Note-legali-e-crediti) apply to the portal and to the institutional sites of the Province. Unless a page says otherwise, the content has the CC BY 4.0 licence, images included. We must credit the source and, where possible, link to the original page.

- **meteotrentino.it** links to these notes from the footer.
- **viaggiareintrentino.it** refers to them in its [legal notes](https://www.viaggiareintrentino.it/it/note_legali/).
- **vit.trilogis.it**, the server of the road webcams, has no licence that we found. We didn't read its whole page. We assume CC BY 4.0, because the page is titled "Webcam Provincia Autonoma di Trento" and viaggiareintrentino.it links to it.

The licence covers the use of the images. It doesn't cover automatic access to the servers.

### Road webcams

[Page](https://vit.trilogis.it/webcam/) of the Servizio Gestione Strade, managed by Trilogis. The menu of [Viaggiare in Trentino](https://www.viaggiareintrentino.it/it/) links to it.

- **List:** `https://vit.trilogis.it/json/webcam`, 45 kB
- **Image:** `https://vit.trilogis.it/cam/cam{number}.jpg`, 640 × 480 or 1280 × 960, 20–140 kB
- **Update:** almost all live images were 0–3 minutes old. The page reads the list every minute.
- **CORS:** no header on the images
- **Licence:** [assumed CC BY 4.0](#licence)

```json
{
	"webcams": {
		"webcam": [
			{
				"Id": "24",
				"Cod": "36",
				"Nome": "CAM49",
				"Direzione": "Rovereto",
				"Url_Immagine": "https://vit.trilogis.it/cam/cam49.jpg?v=1798455244",
				"Km": "375.30",
				"Strada": "SS 12",
				"Localita": "Ravina Cavalcavia",
				"Comune": "Trento",
				"Comunita": "Territorio Val d'Adige",
				"Lat": "46.03916667",
				"Lng": "11.1225",
				"Live": "True",
				"Attiva": "True",
				"TS_Image": "lunedì, 28 dicembre 2026 11:54:04"
			}
		]
	}
}
```

The example leaves out the fields `IP_Webcam`, `ZonaTN` and `Monitoraggio`.

**Access:** the server doesn't permit automatic downloads.

- `robots.txt` says: "Le immagini e i dati delle webcam non possono essere scaricati in modo automatico." It disallows `/cam/` and `/json/`.
- The server returns 403 to the default client names of `curl` and `node`.
- We need permission before our server reads the list or the images. Don't use the client name of a browser to avoid the block.
- The page can't be in an iframe on our site: `frame-ancestors` permits only the sites of the Province and Viaggiare in Trentino.

**Limits:**

- **Dead webcams:** `Live` and `Attiva` are `"True"` for all 110 webcams. A dead webcam has `webcam_outdated.jpg` in `Url_Immagine`. 23 webcams were dead.
- **Bad images:** a live webcam can have a useless image. Ravina Cavalcavia (`CAM49`) was black.
- **Mobile signs:** 9 entries have a name that starts with "PMV CARRELLATO". They are signs on trailers, so the position can change.
- **Date:** `TS_Image` is Italian text, without a time zone.
- **View:** the webcams look at the road. They show snow, ice and fog well, but many show little sky.
- **Old list:** the map of viaggiareintrentino.it has a fixed list from 2021 in its JavaScript code. Don't use it.

### Meteotrentino

[Page](https://www.meteotrentino.it/dati/meteo/webcam/) with 11 webcams near the weather stations. There is no list in JSON.

- **Image:** `https://contenuti.meteotrentino.it/dati-meteo/webcam/{file}`, 800 × 600 to 2048 × 768, 40–220 kB
- **Age:** in the `Last-Modified` header
- **CORS:** `Access-Control-Allow-Origin: *`
- **Licence:** CC BY 4.0, from the [general notes](#licence)
- **Access:** `robots.txt` of the image server disallows everything for all bots. The server didn't block our requests.

The page gives no positions. The positions below are those of the station with the same code or name, from the [Meteotrentino archive](station-data-sources.md#meteotrentino-archive).

| Webcam                    | File                               | Station | Latitude | Longitude | Altitude | Update |
| ------------------------- | ---------------------------------- | ------- | -------- | --------- | -------- | ------ |
| Trento Laste              | `trento_laste/trentoLaste1_37.jpg` | `T0129` | 46.0718  | 11.1357   | 312 m    | 1 h    |
| Passo Costalunga          | `T094_last.jpg`                    | `T0094` | 46.4045  | 11.6136   | 1750 m   | 15 min |
| Peio                      | `pejo/pejo_05_.jpg`                | `T0366` | 46.3644  | 10.6778   | 1585 m   | 1 h    |
| Passo Manghen             | `T384_last.jpg`                    | `T0384` | 46.1749  | 11.4399   | 2035 m   | 15 min |
| Malga Bissina             | `bissina/bissina_05_.jpg`          | `T0373` | 46.0529  | 10.5141   | 1785 m   | 1 h    |
| Malga Zugna               | `T374_last.jpg`                    | `T0374` | 45.8076  | 11.0582   | 1620 m   | 15 min |
| Grigno (Barricata)        | `T407_last.jpg`                    | `T0407` | 45.9799  | 11.5902   | 1345 m   | 15 min |
| Ronchi di Ala             | `T153_last.jpg`                    | `T0153` | 45.7392  | 11.0655   | 692 m    | 15 min |
| Lago di Calaita           | `T429_last.jpg`                    | `T0429` | 46.2006  | 11.7935   | 1605 m   | 15 min |
| San Martino di Castrozza  | `T450_last.jpg`                    | `T0450` | 46.2616  | 11.7963   | 1470 m   | 15 min |
| Paganella (Malga Terlago) | `T406_last.jpg`                    | `T0406` | 46.1430  | 11.0215   | 1790 m   | 15 min |

- The update times come from two checks of `Last-Modified`.
- Peio has two stations, `T0064` and `T0366`, 200 m apart. The page doesn't say which one has the webcam.
- The view of Ronchi di Ala was blocked by an object near the lens.
- Some webcams look at the snow pole of the station, not at the landscape.

## Other sources

### A22

[Webcams](https://www.autobrennero.it/it/#webcams) of the Brenner motorway. 13 in total, 3 in Trentino.

- **Image:** `https://www.autobrennero.it/WebCamImg/km{number}.jpg`, 465 × 405
- **List:** `https://tourism.opendatahub.com/v1/WebcamInfo?source=a22&pagesize=50`, from the [Open Data Hub](#open-data-hub)
- **Update:** one image was a few minutes old. The time is only in the image, there is no `Last-Modified` header.
- **Licence:** CC0 on the Open Data Hub record. We found no terms for the images on the A22 site.
- **Access:** the site has no `robots.txt`

| Webcam            | File        | Latitude | Longitude |
| ----------------- | ----------- | -------- | --------- |
| Paganella Ovest   | `km129.jpg` | 46.1405  | 11.0863   |
| Piedicastello Sud | `km138.jpg` | 46.0639  | 11.1101   |
| Nogaredo Ovest    | `km159.jpg` | 45.9076  | 11.0309   |

### Visit Trentino

[Webcams](https://www.visittrentino.info/it/webcams) of Trentino Marketing, almost all in ski areas. We checked only the 29 that meteo.report lists. The site has more.

- **Image:** `https://webcam.visittrentino.it/webcam/archivio/{id}/last_image.jpg`, 1170 × 660
- **State:** 21 of the 29 images were less than 1 hour old. The oldest was from September 2024.
- **Old images:** the server writes the date over them ("immagine del 21/04/2026"), or shows a placeholder.
- **Advertising:** the Ghiacciaio Presena image had an advertisement in it.
- **Licence:** the [terms](https://www.visittrentino.info/it/articoli/info-pratiche/tos-trentino-it) (sections 1.6 and 12) permit only personal, non-commercial use, and forbid any other use or reproduction of the content

### TINIA / meteo.report

The open data of TINIA has no webcams. The [dataset](https://dati.trentino.it/dataset/previsioni-meteorologiche-locali-per-la-provincia-di-trento) and the [reuse guide](https://gitlab.com/tinia-euregio/tinia-website#how-to-reuse-the-open-data) don't mention them.

The API of the website has them:

- **List:** `https://manager.meteo.report/api/venues/?id_region=fba93146-7192-4190-adab-605435fdeea1&id_venue_type=6`
- **Content:** name, position, altitude, image URL and page URL
- **Webcams:** 38 in Trentino, 9 from Meteotrentino and 29 from Visit Trentino
- **Licence:** meteo.report says that all data outside the open data portals of the provinces is reserved

**Limits:** the list has old entries. The images of Macaion (Est and Ovest) and Ghiacciaio Adamello were more than 1 year old. The position of Malga Bissina is wrong by about 14 km.

### Open Data Hub

[API](https://tourism.opendatahub.com/v1/WebcamInfo) of South Tyrol for tourism data, with 2020 webcams from several countries. No key is necessary.

91 records are in Trentino, 78 of them active:

| Source               | Active | Content                                                    |
| -------------------- | ------ | ---------------------------------------------------------- |
| Dolomiti Superski    | 51     | Ski areas, mostly Val di Fassa, Val di Fiemme and Primiero |
| Feratel              | 23     | Link to the Feratel player                                 |
| A22                  | 3      | See [A22](#a22)                                            |
| IDM (foto-webcam.eu) | 1      | View of Bolzano from the border                            |

- **Licence:** `LicenseInfo` says CC0 for almost all records, but the `License` field of every image is empty. The images are on the servers of Panomax, Feratel and vrealcam, which have their own terms.
- **Duplicates:** the same Feratel webcam can be in the Dolomiti Superski and in the Feratel records.
- It has no webcams from Meteotrentino or from the provincial roads.

### Windy

[Webcams API](https://api.windy.com/webcams) with webcams from all over the world. It needs a key, so we didn't test it.

- **Free plan:** small images only. The image URLs expire after 10 minutes in the documentation, and after 15 minutes on the price page.
- **[Terms](https://api.windy.com/webcams/terms):** show a credit to Windy, link each image to Windy, use only the URLs from the API
- **Professional plan:** 9,990 € per year

### Small and local sites

We found no reuse terms for these sites. Ask the owner.

- **Panomax:** many 360° webcams of ski areas and towns, for example Riva del Garda, Molveno, Ledro and Pinzolo
- **[Valle dei Laghi](https://meteoweb.valledeilaghi.it/):** Associazione Culturale OraNews
- **[Baselga di Piné](https://www.comune.baselgadipine.tn.it/Novita/Notizie/WebCam):** municipality
- **[Pian del Gac](https://www.gatrentino.it/stazionemeteo/webcammeteo.php):** model aircraft field
- **[RAS](https://www.ras.bz.it/de/webcams/):** South Tyrol only. Penegal is near the border.
- **OpenStreetMap:** 35 objects in Trentino have the tag `contact:webcam` or `webcam`. They link to pages, mostly Panomax and campsites. Useful to find more webcams.

### Commercial sites

Don't copy webcams from these sites: ilmeteo.it, 3bmeteo, Windfinder, Feratel and SkylineWebcams.

We read only the [terms of SkylineWebcams](https://www.skylinewebcams.com/en/terms-of-use.html): they forbid copies and automatic extraction, and permit only their own embed code.

## Webcams near the towns

We counted the forecast towns with a live webcam near them. The test includes all 184 towns, and leaves out Ronchi di Ala, the mobile signs and images older than 1 hour. It ignores the altitude.

| Sources                                 | Webcams | Within 3 km | Within 5 km | Within 8 km |
| --------------------------------------- | ------- | ----------- | ----------- | ----------- |
| Meteotrentino                           | 10      | 7           | 16          | 34          |
| Meteotrentino and A22                   | 13      | 15          | 27          | 47          |
| Road webcams                            | 85      | 64          | 124         | 170         |
| **Meteotrentino, A22 and road webcams** | 98      | 73          | **129**     | 171         |
| The same, with Visit Trentino           | 119     | 74          | 133         | 173         |

Towns with no webcam within 8 km from Meteotrentino, A22 and the road webcams: Altavalle, Bieno, Bocenago, Caldes, Cavizzana, Croviana, Luserna, Malé, Pieve di Bono-Prezzo, Sover, Strembo, Terzolas, Valfloriana.

## Open questions

Ask the Servizio Gestione Strade of the Province:

- Can our server read the JSON list and the images automatically? How often, and with which client name?
- Does the CC BY 4.0 licence apply to the images and to the list? Which credit do you want?

Ask Meteotrentino (meteotrentino@provincia.tn.it):

- Can our server download the images, although `robots.txt` disallows it?
- Is there a list of the webcams with their positions?

Ask A22:

- Does the CC0 licence of the Open Data Hub also apply to the images?
