# Science discoveries for the expanded v3 mission

Retrieved and checked **15 November 2026 UTC**, except the unchanged DONKI archive retrieved **14 November 2026**. This is a curated educational catalog, not live telemetry or a new scientific analysis. It supplements the existing [NASA ledger](../NASA_DATA.md). Root owns mission integration, earning triggers and release acceptance; this research does not publish a game.

## Deliverables and interface

- [science-catalog.js](../../web/red-horizon/science-catalog.js) exports `EXTRA_SCIENCE_CARDS` and `SCIENCE_RECORDS`, as JSON-serializable arrays without runtime requests or side effects.
- [science-catalog-v3.json](../../web/red-horizon/data/science-catalog-v3.json) contains identical `cards` and `records` arrays for the citation compiler and native datafile integration.
- [osdr-study.json](../../web/red-horizon/data/osdr-study.json) retains selected actual OSD-37 metadata, a careful interpretation and retrieval/hash evidence.
- [science-catalog-tests.mjs](../../web/red-horizon/science-catalog-tests.mjs) verifies these interfaces and their specific scientific bounds offline.

Every card has `id`, `chapter`, `title`, `text`, `details`, `sourceUrl`, `recordId`, `retrievedUtc`, `units`, `interpretation`, `limitations`, and boolean `archived`. There are **18 cards**, each with a short text of at most **23 words**, below the 28-word limit. Optional details preserve the distinctions that do not belong in a child's immediate task prompt. The 22 source records retain matching provenance. The public citation compiler owns `CITATIONS.md`; this catalog supplies its structured inputs.

## An actual OSDR experiment

**Dataset:** [OSD-37](https://osdr.nasa.gov/bio/repo/data/studies/OSD-37/), DOI `10.26030/zmwr-qf48`, *Comparison of the spaceflight transcriptome of four commonly used Arabidopsis thaliana ecotypes*. The [official metadata API](https://osdr.nasa.gov/osdr/data/osd/meta/37) returned study version **10**. NASA documents that endpoint in the [OSDR section of NASA Open APIs](https://api.nasa.gov/). No API key was used.

| Field | What the retrieved record supports |
| --- | --- |
| Organism and material | *Arabidopsis thaliana*, whole seedlings. The sample factors identify Col-0, Ws-2, Cvi-0 and Ler-0 ecotypes. |
| Flight | ISS, BRIC-19/Petri Dish Fixation Unit, SpaceX CRS-4 in 2014. Seeds germinated on orbit and grew for eight days. |
| Ground comparison | Duplicate BRIC hardware in the ISS Environmental Simulator. A 48-hour scheduling delay allowed the ground environment to follow the recorded flight conditions. |
| Conditions | Approximately 24 degrees Celsius and continuous darkness for the seedling growth experiment. This was not a food-production greenhouse trial. |
| Assay | RNA sequencing compares transcript abundance. No expression matrix, height, edible biomass or yield values are imported into the game. |
| Metadata rows | 56 sample rows: 28 flight and 28 ground. Each condition has eight Col-0, eight Ws-2, six Cvi-0 and six Ler-0 rows. These are metadata counts, not a claim about independent biological replicates. |

The associated primary paper, [Choi et al., DOI 10.1002/ajb2.1223](https://bsapubs.onlinelibrary.wiley.com/doi/10.1002/ajb2.1223), is linked from the study. Its [primary abstract, PMID 30644539](https://pubmed.ncbi.nlm.nih.gov/30644539/), reports shared and variety-specific changes in gene activity, including patterns related to oxidative stress and low-oxygen response. Heat-shock-related transcripts increased and peroxidase transcripts decreased across the four varieties. The abstract supports a cautious lesson about stress-related transcription and natural variation. It does **not** establish that space-grown food crops grow faster, produce more food, are safer to eat, or improve astronaut health. The word “heat-shock” names a protein class; this research does not diagnose an overheated ISS experiment.

The primary abstract and NASA repository metadata were read; full-publication review and independent RNA-seq analysis are not claimed. The paper's stress interpretation is an association in the spaceflight environment. It does not isolate microgravity from every other exposure or calculate a radiation effect.

Two important source inconsistencies remain visible:

- The repository description calls one variety **Ler-2**, while its sample factors, growth protocol and the publication use **Ler-0**. The snapshot retains both labels. Child-facing text says four varieties rather than silently resolving the discrepancy.
- The description says **48 out of 56 expression files** were included in that release. The 56 sample metadata rows do not prove 56 available expression files. No current completeness claim is inferred from that historical sentence.

## Gameplay interpretation

Suggested Nia decision: “Two seedling groups look different. How can we compare the space experiment fairly?” The supported response is to match plant variety and growing conditions across flight and ground groups. If the player chooses the tallest plant, explain that one tall plant cannot establish what space changed, then allow another comparison. This interprets the experiment's comparison design without inventing a yield result.

The greenhouse still needs suitable light, warmth, water and nutrients in the fictional campaign. The experiment's dark-grown seedlings and supplied growth medium do not recommend growing dinner in darkness. The game does not reproduce BRIC hardware, gas exchange or real crop-growth rates.

## Stable card IDs and intended earning moments

These are integration suggestions, not proof that all triggers have been wired or replayed.

| ID | Chapter | Suggested moment |
| --- | --- | --- |
| `v3-gravity` | landing | Complete the guided descent. |
| `v3-sol` | handover | Meet the crew and discuss its schedule. |
| `v3-outside-air` | greenhouse | Discover why the greenhouse needs a controlled enclosure. |
| `v3-controlled-plants` | greenhouse | Compare evidence or preserve the experiment's labels. |
| `v3-sunlight` | circuit | Distinguish sunlight, dust and the failed inverter. |
| `v3-water-to-oxygen` | leak | Recover usable oxygen while respecting water needs. |
| `v3-air-cleaning` | leak | Explain why the filter and oxygen generator do different jobs. |
| `v3-panel-dust` | solar | Clean panels and return safely. |
| `v3-exposed-ice` | ice | Identify ice evidence. |
| `v3-clean-water` | ice | Melt and process collected ice. |
| `v3-crop-needs` | garden | Prepare food after protecting plant conditions. |
| `v3-plant-stress` | garden | Correctly interpret the matched plant comparison. |
| `v3-earth-delay` | comms | Send evidence and await a reply. |
| `v3-archive-class` | comms | Compare actual archived DONKI class labels. |
| `v3-sample-care` | explore | Seal the sample and remove fictional training tracer. |
| `v3-slow-journey` | return | Check departure supplies or begin the journey home. |
| `rad-particles` | radiation | Read the simulated particle monitor. |
| `rad-shelter` | radiation | Gather the crew in the planned storm room. |

The radiation evidence owner supplied the last two cards and their exact provenance. They use a qualitative monitor and shelter-planning principle, with no numerical shielding factor, clinical threshold or calculated astronaut dose. Primary sources are [NASA's radiation explainer](https://www.nasa.gov/humans-in-space/positive-negative-or-neutral-it-all-matters-nasa-explains-space-radiation/) and the [Orion radiation handout, NP-2014-03-001-JSC, page 2](https://www.nasa.gov/wp-content/uploads/2015/11/np-2014-03-001-jsc-orion_radiation_handout.pdf). An Orion planning example does not validate a Mars habitat design, and shelter does not eliminate the persistent cosmic-ray background.

Other source-specific numbers are retained with units in the catalog: [NSSDCA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) mean gravity 3.73 m/s², 24.6597 hours per solar day, outside-air CO2 95.1% by volume, and the 586.2/1361.0 W/m² reference irradiance ratio; [Mars Relay Network](https://science.nasa.gov/mars/mars-relay-network/) approximately 3 to 22.4 minutes one way; [Phoenix PIA10906](https://science.nasa.gov/photojournal/disappearing-ice/) four days in its ice comparison. These provide context, not game timers or production rates. [ECLSS](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/), [NASA food-crop research](https://www.nasa.gov/science-research/nasa-plant-researchers-explore-question-of-deep-space-food-crops/), [InSight PIA25287](https://science.nasa.gov/photojournal/insights-final-selfie/) and the [Mars 2020 cleanliness press kit](https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/spacecraft/biological_cleanliness/) support the qualitative engineering links.

## Archive and integrity limits

The existing [DONKI summary](../../web/red-horizon/data/donki-summary.json) and unchanged raw snapshot are reused without another request. Dataset `DONKI-FLR-2024-05-08_2024-05-12` contains 76 returned catalog records, not every solar flare. Its strongest returned class is X5.8, record `2024-05-11T01:10:00-FLR-001`, peaking `2024-05-11T01:23Z`. The card links the [actual record](https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30711/-1). A historical flare class is not current Mars weather, a fictional power-fault diagnosis, or a dose conversion.

The exact OSDR metadata response was retrieved at `2026-11-15T05:04:05.439958Z`: **702,944 bytes**, SHA256 `4bc25418e32e10fdf48df56409fae31571d39d564c8dd5bd02490cb80c36f5e6`. The snapshot retains selected factual fields and curated interpretation, rather than the full response or raw sequencing reads. Its `sourceResponseSha256` identifies those retrieved response bytes; it must not be presented as the retained file's own hash.

The retained `curated` object's SHA256 is `5264a6a99bf131f4ff82bd43b81548cc7a6590ac208c9e2461cea56f6067a5e0`. `sourceFieldsSha256` separately binds the selected factual fields. Both use recursively sorted keys, compact UTF-8 JSON, no trailing newline. The test recomputes both hashes. The metadata may change on the live service, so future responses need a new dated review.

All landing physics, repair quantities, crop rewards, filtration success rules, reserves, drilling credit values and return animation timing remain game balance. The ice snapshot's numerical rules are owned by the member model; this catalog does not rewrite them. Existing image attribution remains unchanged. No NASA endorsement is claimed.

## Checks actually run

`node web/red-horizon/science-catalog-tests.mjs` first failed because the new module did not exist, then passed **seven focused checks** after implementation: JS/JSON parity and unique bounds; complete short-card provenance; complete citation records; actual flight/ground metadata grouping and caveats; retained-data hashes; unchanged DONKI bytes and selected record; and qualitative radiation limits.

Manual integration check for the owner: earn one card, open its optional details, inspect its source ID/date/units/limits, follow its NASA link, and verify reading does not advance the mission. For the plant decision, choose the tallest-plant response first, read the correction, then choose matched conditions. These gameplay checks, final packaging and native/browser replay belong to the integrator and have not been run by this research task.
