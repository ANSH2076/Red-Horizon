# Red Horizon: 90-second judging guide

**Published v3, 15 November 2026.** Release `red-horizon-story-20261115-r1` is live at https://voiddevs3.brenism.com/. Browser/native acceptance and public HTTPS delivery checks passed. [Release notes](STORY_V3_RELEASE.md) separate the available source checks from final artifact proof.

## One-screen blueprint

**For children ages 7 to 12:** land on Mars, help a named crew restore its home, and bring the visiting crew safely to Earth. The learning goal is to explain an engineering consequence and correct a decision using evidence. Child learning outcomes remain unmeasured.

**Mission:** beacon landing → battery and cabin → greenhouse → inverter → hull, oxygen and heat → solar → **6.1: particle alert and crew shelter** → ice and water → plant comparison and dinner → Earth report → samples → Earth arrival and four personal crew messages.

| Criterion | Points | Show or explain |
| --- | ---: | --- |
| Impact | 10 | Help people, observe connected systems and recover from a plausible wrong answer. Three thinking decisions cover inverter evidence, a fair plant comparison and departure preparation. |
| Creativity | 10 | Leo's welcome lamp, Nia's growing log, Mira's crew list and Ari's sample label connect practical jobs to four distinct characters and a personal ending. |
| Validity | 10 | Observe before repairing. Physically gather the crew into shelter, keep cabin ventilation working and read the local all-clear. Distinguish source facts from fictional timing and resources. |
| Relevance with NASA data | 10 | Actual OSD-37 metadata supports the matched-controls decision; actual archived DONKI records support the flare comparison. Eighteen new discoveries retain source IDs, dates, units and limits. |
| Presentation | 10 | A guided opening, named crew, original animated art, procedural audio and optional notebook details support a clear story. Show the full blueprint when the short visit ends. |

**Total: 50 points, equally weighted.** Explain the complete design even when judges only have time to play the opening.

## Spoken demo

Before the visit, open the published game at 1280×720 and keep this blueprint beside it. The normal landing targets 45 to 60 seconds. Do not promise a whole campaign in 90 seconds; if descent takes longer, pause and move to the blueprint.

| Time | Action and words |
| --- | --- |
| 0 to 15 s | Begin and start piloting. “Red Horizon is a Mars mission for children aged seven to twelve. Follow the beacons with A, D and Space. You are arriving to help a crew finish its handover and return home.” |
| 15 to 55 s | Fly the corridor. “The landing gives you room to learn. Later, the challenge is thinking about connected systems: making oxygen needs water and power, but people need drinking water too. Wrong guesses get an explanation and another try.” |
| 55 to 70 s | Show touchdown and Leo's welcome, or pause if still descending. “Leo welcomes you while Mira, Nia and Ari work nearby. Each has a personal goal. Your repairs, careful notes and crew checks return in their ending messages.” |
| 70 to 90 s | Point to the blueprint. “NASA's real plant study supports a fair-comparison decision. A separate simulated particle alert asks you to shelter everyone and keep air moving. Archived flare classes are not astronaut doses. The notebook and separate citations show the evidence and limits.” |

If more time remains, open **Mission files**, expand the NASA library and **Look closer** on an OSDR or radiation card. The library is available before every card is earned; do not present an unearned card as a completed task. **Sources / Citations** opens the separate local [CITATIONS.md](../web/red-horizon/CITATIONS.md).

## Evidence to have ready

- **OSDR:** [OSD-37 metadata API](https://osdr.nasa.gov/osdr/data/osd/meta/37), dataset `OSD-37`, DOI `10.26030/zmwr-qf48`, retrieved `2026-11-15T05:04:05.439958Z`. Arabidopsis seedlings grew for eight days with matched flight and ground groups. Units include days, degrees Celsius, hours and metadata-row counts. The decision matches variety and conditions; the study does not prove that all space crops grow better. Naming and file-availability caveats remain in the [curated snapshot](../web/red-horizon/data/osdr-study.json).
+- **Radiation:** the [reviewed radiation ledger](research/radiation-design-v3.md) supports particle monitoring, a planned shelter and working sealed-cabin air systems. Chapter 6.1 requires actual crew arrival, headcount and a local all-clear. Its alert, wait and protection are fictional; no dose or measured shielding factor is supplied. Background radiation remains after the simulated alert.
+- **DONKI:** dataset `DONKI-FLR-2024-05-08_2024-05-12`, retrieved `2026-11-14`, contains 76 returned catalog records. Its strongest class is X5.8, [record `2024-05-11T01:10:00-FLR-001`](https://ccmc.gsfc.nasa.gov/DONKI/view/FLR/30711/-1), peak `2024-05-11T01:23Z`. Units are catalog counts, class strings and UTC times. This is a historical comparison, not current Mars weather.

The new [catalog](../web/red-horizon/data/science-catalog-v3.json) contains 18 discoveries and 22 source records. The compiled public citations contain **198 URL/record pairs, 158 public URLs and zero uncovered URLs**; **11 historical metadata omissions** are honestly marked. Coverage does not independently validate every claim. Source notes distinguish NASA context, original interpretation, media and design references.

**Proof available:** 204 Node checks with zero skips, 13 explicit engine checks, 40 Python tests and 68 browser checks passed. Official GameMaker runtime `2026.0.0.23` passed 202 native assertions. Native visual/key input proof is linked through the documented citation-only data refresh. Browser audio and decorative presentation differ from native; full native manual replay, learning gains and average child play time remain unmeasured. The browser is a separately maintained port, not an official GameMaker HTML5 export.

**Team:** Shreyans, Aaditya, Sudarshan, Ansh and Muskaan, matching the existing [credits](../web/red-horizon/index.html). Coding assistance from Codex. NASA has not reviewed or endorsed the game.
