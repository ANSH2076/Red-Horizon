# Stage 5: real repair names and earned NASA discoveries

Ansh requested NASA-sourced equipment names, engaging short mission text, and facts unlocked after successful work, with simple reading for roughly ages 7–15 and optional deeper explanations. This update stays within the authorized Stage 5 assignment. Task owns applying the copy to the shared game and other chapters.

## Selected names and their limits

| Game item or system | Evidence and use | Limit kept explicit |
| --- | --- | --- |
| **Kapton tape + epoxy seal kit** | NASA's archived FY2020 report describes temporary Kapton tape followed by epoxy sealant for a Soyuz MS-09 hull pinhole. The carried kit visibly contains a tape roll and sealant; the repair finishes with a sealed hull patch. | This combined kit is a game item using documented material names, not an identified flight kit/product. Tape alone is not a permanent broken-glass repair. No curing duration, service life, or Mars certification is inferred. |
| **Oxygen Generation Assembly (OGA)** | NASA ECLSS describes an assembly that splits water into oxygen and hydrogen. The game's device consumes water and power to improve oxygen availability. | CO2 removal and total pressure remain different jobs. Hydrogen handling and real production rates are not simulated. |
| **MLI thermal wrap** | NASA describes multi-layer insulation blankets and electric heaters as different thermal-control tools. The player secures the wrap before powering the heater. | The equipment wrap borrows a spacecraft-blanket concept. The fictional installation is not a documented repair to an actual NASA heater. |
| **Electric resistance heater** | NASA identifies electric resistance heating in spacecraft thermal control. | The shared circuit, status bars, heat loss, and electrical costs remain invented game rules. |

The leak is a small **hull pinhole**, not a shattered pressure window. Its artwork was updated to match the evidence. Normal play uses short prompts; longer distinctions stay in optional discovery notes.

## Primary-source record ledger

Retrieved **2026-11-14 UTC**. Historical publication/event dates below are separate from retrieval.

1. [NASA FY2020 Congressional Justification](https://www.nasa.gov/wp-content/uploads/2023/04/nasa-fy-2020-congressional-justification.pdf), section **LSO-9**, Operations and Maintenance; historical event **2018-08-30**, Soyuz MS-09. Record ID: `NASA-FY2020-CJ / LSO-9 / Soyuz-MS-09-2018-08-30`. The archived report describes a hole approximately **2 millimeters in diameter**, temporary Kapton tape, then epoxy sealant that stabilized pressure. Units: **mm** for the historical diameter; other statements qualitative. Interpretation: a short historical discovery after the fictional hull repair. The 2 mm value is not a game leak-rate input. The full PDF exceeded the web reader's size limit; the relevant indexed NASA passage was read, and the original PDF was downloaded to ignored `output/stage5/research/` for provenance. No physical PDF page number is guessed.
2. [NASA Environmental Control and Life Support Systems](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/), page updated **2025-04-04**. Record ID: `environmental-control-and-life-support-systems-eclss`, sections Overview and Oxygen Generation System. Units: **not applicable, qualitative**. Interpretation: pressure/oxygen distinction and water/electricity-to-oxygen fact cards. Imported numerical data: **none**.
3. [NASA Basics of Space Flight, Chapter 11](https://science.nasa.gov/learn/basics-of-space-flight/chapter11-4/), Temperature Control Subsystems. Record ID: `basics-of-space-flight/chapter11-4`. Units: **not applicable, qualitative**. Interpretation: MLI and electric-heater discovery cards. This is spacecraft context inspiring fictional Mars equipment, not a validated habitat thermal model.
4. [NASA Technical Reports Server record 19700022653](https://ntrs.nasa.gov/citations/19700022653), **NASA-CR-107243 / KSC-TR-1043**, published **1970-01-01**. Title: *Vacuum jacketed umbilical lines technology advancement study. Task 3, sub-task 2 — Vacuum and CO2 jacketed line repair techniques*. The catalog metadata and indexed evaluation were consulted. A foil-tape evaluation in the report was not recommended for further testing. Interpretation: do not select an arbitrary commercial tape merely because NASA tested it. This historical **transfer-line** study is not evidence for a long-lasting spacecraft window repair. No numerical values or tool from this record are imported into the game. Units used: **not applicable, qualitative selection note**. Direct PDF retrieval was blocked; no full-report review is claimed.
5. [Federal SBIR award database record 8998](https://www.sbir.gov/awards/8998), NASA contract **NNM07AA15C**, agency tracking number **054594**, award year **2007**, *Light-Curing Structural Tape for In-Space Repair*. This NASA-funded proposal describes resin-impregnated glass fabric cured with an LED array. It is a **research proposal**, not evidence of flight use or a certified glass-window repair. Units used: **not applicable, qualitative**. Kept as background for Task, not implemented as a proven tool or added as another gameplay system.

Machine-readable selected-source provenance and equipment mappings are in `web/stage5/science-sources.json`, copied into the native project's datafiles. Every earned card also carries its NASA URL, record ID, retrieval date, and units.

## Mission language and learning

- Picking up the kit: **“Kapton tape + epoxy. Seal team, go!”**
- Repair prompt: **“HOLD E · Apply epoxy”**.
- Oxygen control: **“Start OGA”**, with the full name in help and its earned fact.
- Insulation repair: **“Secure MLI wrap”**, with “multi-layer insulation” explained in the earned fact.
- Result cues include **“Hiss stopped!”**, **“Breath boost complete!”**, and **“Warm again!”**.

Five discoveries are tied to completed work: **Leak detective!**, **Air is a team!**, **Water → breath!**, **Space blanket hero!**, and **Heat keeper!** Main facts are at most 28 words. One compact, nonblocking card appears at a time; each remains available in an optional journal. Deeper explanations and NASA links are an explicit choice and pause the mission. The simple fact is suitable for younger readers; older players can expand the engineering terms and limitations without another tutorial wall.

Oxygen and heat discoveries trigger when usable mission recovery is reached, rather than waiting for a later machine cutoff. Repeated successes do not duplicate cards. The standalone host retains earned discoveries across Retry; hosts integrating the module should union earned IDs when restoring a checkpoint.

## Integration copy for Task

- Preserve the existing module API, coordinates, proximity rules, resource rates, and checkpoints.
- Additive export: `LEAK_DISCOVERIES`, keyed `seal`, `pressure`, `oxygen`, `insulation`, `heat`. Each value has `title`, `fact`, `details`, `sourceUrl`, `recordId`, `retrievedUtc`, and `units`.
- Additive state: `discoveries` (earned IDs), `discoveryId` (latest ID), `discoveryTime` (brief visibility timer). Native model exposes `stage5_discovery(id)` and the same state fields; no new shared resource metadata is required.
- Render one short current card, suppress competing transient captions, and retain all earned cards in optional notes. The module does not own shared DOM, movement, actor, camera, or pause menus.
- To replace “spare” in other chapters, name the actual device being repaired only after matching its fictional function to a source. An air-cleaning filter must not be presented as an oxygen generator. Task can reuse the proven pattern for other chapter-specific facts.
- Source and copy changes belong in the next reviewed release. Older published versions remain intact; this session does not switch hosting pointers.
