# Alert data sources

Reference for the civil protection alerts ("allerte") in Trentino. All sources were checked on 27 December 2026, unless a line says "not tested".

For the other sources, see [Station data sources](station-data-sources.md), [Radar and nowcasting data sources](radar-and-nowcasting-sources.md) and [Satellite data sources](satellite-sources.md).

## Summary

| Source                                                      | Current status                  | History                               | Licence                                                      | Useful for us                          |
| ----------------------------------------------------------- | ------------------------------- | ------------------------------------- | ------------------------------------------------------------ | -------------------------------------- |
| [Meteotrentino JSON file](#meteotrentino-json-file)         | **Yes**                         | No                                    | CC BY 4.0, [general notes](#licence-of-the-provincial-sites) | **Yes**, after we ask about the status |
| [Provincial archive](#provincial-archive)                   | Text only                       | **Yes**, since 2012, some with reason | Not stated on the site                                       | **Yes**, for the reason                |
| [Meteotrentino archive table](#meteotrentino-archive-table) | Text only                       | **Yes**, since 2012, no reason        | CC BY 4.0, [general notes](#licence-of-the-provincial-sites) | **Yes**, for the date, colour and PDF  |
| [National bulletins (DPC)](#national-bulletins-dpc)         | Once a day, no heat or wind     | Yes, daily since 2020                 | **CC BY 4.0**                                                | No, it misses heat alerts              |
| [MeteoAlarm](#meteoalarm)                                   | Warnings of another institution | No                                    | Similar to CC BY 4.0, with more rules                        | No                                     |
| [TINIA / meteo.report](#sources-without-alerts)             | No                              | No                                    | —                                                            | No                                     |
| [dati.trentino.it](#sources-without-alerts)                 | No                              | No                                    | —                                                            | No                                     |

**Recommendation:** use the JSON file for the current status and the Meteotrentino table for the last alerts. Add the reason from the provincial archive when the title has it. The meaning of `status: "Test"` and the licence are [open questions](#open-questions).

The national bulletins can't replace the provincial sources: they don't include heat alerts, also when the Province issues an orange one.

## Terms

- **Allerta:** a formal notice of the provincial civil protection. The colours are yellow ("ordinaria"), orange ("moderata") and red ("elevata").
- **Reason:** the type of risk, for example "idrogeologica", "idraulica", "temporali", "vento" or "temperature elevate".
- **DPC:** Dipartimento della Protezione Civile, the national civil protection.

## Provincial sources

### Licence of the provincial sites

The footer of meteotrentino.it links to the [legal notes of the Province](https://www.provincia.tn.it/Informative/Note-legali-e-crediti). They apply to the portal and to the institutional sites of the Province. Unless a page says otherwise, the content has the CC BY 4.0 licence, and data and documents are open data. We must credit the source and, where possible, link to the original page.

The notes are general and don't name the alerts. The site avvisi.protezionecivile.tn.it has no link to them.

### Meteotrentino JSON file

The [Meteotrentino homepage](https://www.meteotrentino.it/) loads this file to show the alert banner.

- **URL:** `https://www.meteotrentino.it/wp-content/uploads/jsonfiles/allerte.json`
- **Content:** the current alerts, with field names from the CAP standard
- **Update:** about every minute. `Last-Modified` was 18 seconds old when we checked.
- **CORS:** no header, so the request must go through our server
- **Licence:** CC BY 4.0, from the [general notes](#licence-of-the-provincial-sites)

Without an alert, the file contains:

```json
{
	"identifier": "0",
	"sender": "dip.protezionecivile@provincia.tn.it",
	"sent": {},
	"status": "Test",
	"msgType": {},
	"info": {
		"language": "it-IT",
		"category": "Met",
		"event": "VERDE",
		"description": "Nessuna allerta in corso.",
		"urgency": "Unknown",
		"severity": "Unknown",
		"certainty": "Unknown"
	}
}
```

We haven't seen the file during an alert. The [script of the Meteotrentino site](https://www.meteotrentino.it/wp-content/themes/EGPbs5-child/js/meteo-alert.js) shows how it reads it:

- `info` is an object for one alert, and an array for more alerts
- `info.event` is `Giallo`, `Arancio` or `Rosso`
- `info.headline` is the title, and can be `null`
- `info.description` is the text. The value "Nessuna allerta in corso." means no alert, and any other value means an alert. This is the only check of the site.
- `status` and the other CAP fields are not used

**Limits**

- `status` is `"Test"`. In CAP, this means that receivers must ignore the message, but the Meteotrentino site doesn't read this field. We don't know if the value changes during a real alert.
- The file has no time of its own when there is no alert. Use `Last-Modified` to know if it is recent.

### Provincial archive

List of all notices of the provincial civil protection.

- **URL:** `https://avvisi.protezionecivile.tn.it/elencoavvisi.aspx`
- **Content:** 303 notices, from 2 February 2012 to 20 October 2026. Each has a title and a date.
- **Reason:** in the title of 7 of the 9 notices since 4 August 2026, for example "ALLERTA ORDINARIA (gialla) temporali, idrogeologica e vento". Before that date, almost all alerts have only the colour.
- **Links:** each notice opens `/PDFViewer.aspx?enc=…`, not the PDF file. To link to the file, use the [Meteotrentino table](#meteotrentino-archive-table) and match the date.
- **Format:** HTML page, 215 kB. No API.
- **Current status:** the [home page of the site](https://avvisi.protezionecivile.tn.it/) shows "Nessuna allerta in corso" as HTML. We can use it to check the JSON file.
- **Licence:** not stated on the site

The PDF has the full text, the reasons and the exact validity. The PDF is the only source with the reason and the colour of each day: one notice can have more than one colour. The alert of 20 October 2026 is [an example](https://avvisi.protezionecivile.tn.it/PUB/PDF/4480/2026_10_20_Allerta_ordinaria_gialla.pdf): published on 20 October at 11:40, valid from 21 October 00:00 to 22 October 12:00.

**Limits**

- The date is the day of publication, not the start of the alert.
- The titles are written by hand, so the format changes. One title is missing (19 August 2026).
- Older entries are not only alerts. The list also has "avviso meteo", "messaggio mirato" and "cessata allerta".

### Meteotrentino archive table

- **URL:** `https://www.meteotrentino.it/contatti-e-informazioni/sistema-di-allerta-provinciale/`
- **Content:** "Allerte attive" as text, and "Archivio allerte" as an HTML table with file, date and colour
- **History:** 275 rows, from 2 February 2012 to 20 October 2026. Only 96 rows have a colour: 86 yellow, 8 orange, 2 red.
- **Links:** direct links to the PDF files
- **Licence:** CC BY 4.0, from the [general notes](#licence-of-the-provincial-sites)

It is easier to read than the provincial archive, because the date and the colour have their own columns. It doesn't have the reason.

The two lists are not equal: 37 notices are only in the provincial archive and 9 are only in the table. The 20 most recent notices are in both.

## National bulletins (DPC)

[Repository on GitHub](https://github.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica) with the national bulletin of the DPC. The regions and the autonomous provinces provide the levels.

- **List of files:** `https://api.github.com/repos/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/git/trees/master?recursive=1`
- **Bulletin:** `https://raw.githubusercontent.com/pcm-dpc/DPC-Bollettini-Criticita-Idrogeologica-Idraulica/master/files/{yyyymmdd}_{hhmm}.json`, about 2 kB. It contains the links to the data for `today` and `tomorrow`.
- **Data:** TopoJSON, about 1.2 MB for each day, for all of Italy
- **Zone:** all of Trentino is one zone. `Nome zona` is `Provincia Autonoma di Trento`.
- **Update:** once a day, usually before 16:00. There can be a second bulletin on the same day.
- **History:** 2613 files, from 1 January 2020 to 26 December 2026
- **Licence:** [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.it)

Fields for each zone, for example "Ordinaria per rischio temporali / ALLERTA GIALLA":

- `Rappresentata nella mappa`: the highest level
- `Per rischio idraulico`
- `Per rischio temporali`
- `Per rischio idrogeologico`

**Limits**

- It has no wind and no temperature alerts. During a heat alert it says "NESSUNA ALLERTA".
- The level for tomorrow can change. On 28 June 2026 it was "NESSUNA ALLERTA" for 29 June, and the bulletin of 29 June was yellow.
- A new alert can appear hours after the provincial notice, because the bulletin is daily.
- There is no text and no exact validity, only "today" and "tomorrow".
- The file name contains the time of publication, so we need the list of files to find it.

### Comparison with the provincial alerts

We compared 13 provincial notices of 2026: the last 12, and the orange one of 27 June.

| Provincial notice                                                 | National level for Trentino                               |
| ----------------------------------------------------------------- | --------------------------------------------------------- |
| 20 October, idrogeologica e idraulica                             | Yellow                                                    |
| 9 September, idrogeologica                                        | Yellow                                                    |
| 8 September, reason not in the title                              | Yellow, for storms                                        |
| 28 August, temporali, idrogeologica e vento                       | Yellow, for storms                                        |
| 19 August, no title                                               | Yellow, for storms                                        |
| 16 August, temporali e idrogeologica                              | Yellow, for storms                                        |
| 9 August, temperature elevate                                     | **No alert**                                              |
| 6 August, temporali e idrogeologica                               | Yellow, for storms                                        |
| 4 August, temperature elevate                                     | **No alert**                                              |
| 31 July, reason not in the title                                  | Yellow, for storms                                        |
| 30 July, temperature elevate                                      | **No alert**                                              |
| 20 July, temporali e idrogeologica                                | Yellow, but only in the third bulletin of the day (23:31) |
| 27 June, **orange** for temperature elevate, yellow for temporali | **Yellow** for storms, from 28 June                       |

We didn't look for national alerts that have no provincial notice.

## MeteoAlarm

European service with the warnings of the national weather services.

- **URL:** `https://feeds.meteoalarm.org/feeds/meteoalarm-legacy-atom-italy`
- **Content:** Atom feed with CAP fields, one area for each region

The Italian warnings don't come from the provincial civil protection, so they can differ from the official alerts of the Province. The feed had no entry for Trentino when we checked. The feed says that its licence is equivalent to CC BY 4.0, with more rules for redistribution. History not tested.

## Sources without alerts

- **TINIA / meteo.report:** no alerts. We searched the current code of the [website](https://gitlab.com/tinia-euregio/tinia-website) and of the [manager](https://gitlab.com/tinia-euregio/tinia-manager) (December 2026), and the [data model](https://gitlab.com/tinia-euregio/tinia-manager/-/blob/main/docs/data_models.md). It has only text bulletins and numeric data. The obvious paths, such as `/api/alerts/` and `/var/data/alerts.json`, return 404. The API schema returns 403, so we can't exclude a private endpoint.
- **dati.trentino.it:** a search for "allert", "protezione civile", "avvisi" and "rischio" found no dataset with these alerts.
- **valanghe.report:** the avalanche bulletin is a different product. It is not a civil protection alert.

## Open questions

Ask the provincial civil protection (dip.protezionecivile@provincia.tn.it) or Meteotrentino (meteotrentino@provincia.tn.it):

- Does the CC BY 4.0 licence of the legal notes apply to the JSON file, the archive and the PDF files? Which credit do you want?
- Why is `status` always `"Test"`? Does it change during a real alert?
- Is there an example of the file with an alert, and with two alerts at the same time?
- Does the file show an alert from its publication, or only from the start of its validity?
- Does the file include all types of alert, also "temperature elevate"?
- Is there a machine-readable archive?
