# NASA context, photographs and archived data

The campaign packages source-backed educational context offline. It does not query space-weather data while a child plays. Its future human Mars base, cascading failures, resource bars, repair costs and compressed times are fictional game rules. Native and browser resource values are normalized game status, not oxygen concentration, cabin pressure, temperature, dose or mission hardware specifications.

## Integration files

- `web/red-horizon/science.js` exports `SCIENCE_CARDS` and `DONKI_SUMMARY`.
- `web/red-horizon/data/science-cards.json` and `donki-summary.json` are matching plain JSON snapshots.
- `web/red-horizon/data/donki-flares-2024-05-08-12.json` is the unchanged previously fetched official FLR response.
- `web/red-horizon/science-sources.json` preserves the five original context records and appends numerical provenance, archive interpretation and photographic credits.
- `web/red-horizon/nasa-media/` contains five downloaded NASA-published JPEGs and `provenance.json`.

Cards have `id`, `chapter`, `title`, concise `text`, optional `value` and `unit`, `sourceUrl`, `recordId`, `retrieved`, `credit`, and optional relative `image` and `imageAlt`. They cover landing, handover, greenhouse, circuit investigation, leak/oxygen, solar power, ice, gardening, communication delay, sampling and return. Two solar cards distinguish distance from panel dust. The UI may offer these as collected mission facts without interrupting every repair. Image paths remain relative so the same files work under a version archive URL.

The game draws its original pixel scenery and characters. The photographs belong in optional mission cards and the closing gallery; they are not photographs of the fictional outpost. Original source labels and credits must be visible when the images are displayed.

## Numerical facts and interpretation

| Fact | Source value and units | Interpretation |
|---|---|---|
| Surface gravity | [NSSDCA Mars Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html): mean 3.73 m/s²; Mars/Earth ratio 0.380 | About 38% of Earth's gravity. The lander's assistance and pixel movement are not calculated from this value. |
| Rotation and solar day | [Mars Facts](https://science.nasa.gov/mars/facts/) rounds rotation to 24.6 hours. NSSDCA lists rotation 24.6229 h and solar day 24.6597 h. | Card says 24.6 h per rotation. A sol is a solar day of about 24 h 40 min. The two periods are not interchangeable. |
| Atmosphere | NSSDCA: CO2 95.1% by volume | Rounded to about 95%. This is outside Mars air, not the composition of the habitat or its status bar. Plant shelter needs are supported separately by [Deep-Space Food Crops](https://www.nasa.gov/science-research/nasa-plant-researchers-explore-question-of-deep-space-food-crops/), 17 February 2016. |
| Sunlight | NSSDCA solar irradiance: Mars 586.2 W/m², Earth 1361.0 W/m² | 586.2 / 1361.0 rounds to 43%. These reference irradiances describe planetary distance; actual array output also depends on dust, geometry and hardware. No card value sets the linear game cleaning reward. |
| Earth signal delay | [Mars Relay Network](https://science.nasa.gov/mars/mars-relay-network/): approximately 3 to 22.4 minutes one way, depending on orbital positions | Child copy rounds the upper end to 22 minutes. A request and reply require both journeys plus processing. Story waits are explicitly compressed. |
| Oxygen generation | [ECLSS](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/): water is electrolyzed to yield oxygen and hydrogen | Water and electricity compete with other needs. The game does not claim its specific machinery, rates or repair sequence reproduce ISS hardware. |
| Ice sublimation | [PIA10906](https://science.nasa.gov/photojournal/disappearing-ice/): source describes Phoenix Sols 20 and 24, June 2008, as a four-day comparison | Exposed ice can become gas directly. The JPEG is retained unchanged; its historical trench is not a map of the game's drill site or proof that untreated ice is drinkable. |
| Rover selfie | [PIA24836](https://science.nasa.gov/photojournal/perseverances-selfie-at-rochette/): 57 individual images per selfie version, acquired 10 September 2021 | A memorable example of how observations combine into evidence. Rock holes are actual sample-drilling locations, not confirmed evidence of life. |

All source URLs, record IDs, retrieval dates, units and gameplay interpretations are also machine-readable. Facts were checked on 14 November 2026. Firecrawl credits were already unavailable, so the research used the available web tools and direct official NASA-hosted asset downloads.

## DONKI archive

Source query: [official NASA CCMC FLR API, 8 to 12 May 2024](https://ccmc.gsfc.nasa.gov/DONKI-API/get/FLR?startDate=2024-05-08&endDate=2024-05-12).

The supplied response contains **76 records with 76 unique flare IDs: 67 M-class and 9 X-class**. Its strongest class is **X5.8**, record `2024-05-11T01:10:00-FLR-001`, peaking at `2024-05-11T01:23Z`. The summary includes selected actual record IDs, source record links, instrument labels, version IDs and UTC timestamps. The raw file's SHA256 is recorded in the summary and verified without refetching.

These are counts of returned catalog records, not an exhaustive census of every solar flare. The catalog labels and associated records can change as the archive is revised. The [DONKI rules](https://ccmc.gsfc.nasa.gov/tools/DONKI/) describe the information as prototyping quality in a research context. Credit: NASA CCMC and the Moon to Mars Space Weather Analysis Office. This educational display is not an event-validation study.

A suitable data-backed task is to compare the displayed archived classes and choose the strongest report to transmit first. Sending a compact class/time summary before a large image can conserve the fictional transmitter's energy. The child makes an evidence-based information-priority choice; the cost is a game rule. The event is explicitly marked **ARCHIVE / MAY 2024**. It must not be presented as the game's current solar storm, a Mars arrival forecast, a diagnosis of the inverter failure, a radiation dose, or an actual requirement to delay astronauts.

## Photographs and credits

| Local JPEG | Record | Acquired | Credit |
|---|---|---|---|
| `perseverance-landing.jpg` | [PIA24428](https://science.nasa.gov/resource/high-resolution-still-image-of-perseverances-landing/) | 18 February 2021 | NASA/JPL-Caltech |
| `perseverance-sample.jpg` | [PIA24836](https://science.nasa.gov/photojournal/perseverances-selfie-at-rochette/) | 10 September 2021 | NASA/JPL-Caltech/MSSS |
| `insight-dust.jpg` | [PIA25287](https://science.nasa.gov/photojournal/insights-final-selfie/) | 24 April 2022 | NASA/JPL-Caltech |
| `phoenix-ice.jpg` | [PIA10906](https://science.nasa.gov/photojournal/disappearing-ice/) | June 2008 | NASA/JPL-Caltech/University of Arizona/Texas A&M University |
| `earth-apollo17.jpg` | [AS17-148-22727 / SVS 30613](https://svs.gsfc.nasa.gov/30613/) | 7 December 1972 | NASA / Earth Science and Remote Sensing Unit, Johnson Space Center |

The five files total **1,637,252 bytes**, below 2 MB. They were downloaded unchanged from official published JPEGs or NASA's web renditions. The project did not generate or retouch them. InSight's black mosaic margins are part of its published image. No recognizable-person publicity image or separate agency insignia was selected.

Educational/informational factual display follows the linked [NASA media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) and [JPL image-use policy](https://www.jpl.nasa.gov/jpl-image-use-policy/), retaining the original multi-organization credit. No third-party copyright restriction was marked on the fetched captions. This is not a blanket assertion that every NASA-hosted asset is CC0. NASA, JPL and Caltech have not reviewed or endorsed this game, and the project's explanatory copy is its own interpretation.

## Checks and repeatable verification

Run:

```bash
node web/red-horizon/data/verify-science.mjs
```

The seven checks parse the exports, compare the offline JSON, validate source fields, verify the five JPEG signatures and SHA256 hashes, enforce the byte budget, and rederive archived DONKI counts, classes and selected timestamps from the unchanged raw response. The result is saved to `data/science-validation.json`. Each photograph was also decoded using Pillow and visually inspected locally; no image edits were performed.

Manual integration check: open a fact card, read its short claim and units, inspect the real image, open its source link, then return to the mission. Verify the archive marker remains visible on DONKI facts, facts do not advance resource timers while the game is paused, and images load from the same package without gameplay-time network requests. Build inclusion and browser acceptance remain the integrator's checks.
