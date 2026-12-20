# Radiation evidence and design contract, v3

Retrieved on **2026-11-15 UTC** for the owner-authorized v3 research task. This deliverable changes documentation and a citation ledger only. It does not implement gameplay, calculate crew dose, or establish medical or mission-operation thresholds.

The public citation compiler should read [radiation-science.json](../../web/red-horizon/data/radiation-science.json). Every adopted source has a stable game ID, public URL, record ID, retrieval date, units, claim, gameplay interpretation, limitations, archive flag and read coverage. Here, `archived: true` means a dated game reference snapshot, not that the source agency retired its page. Retrieval dates have calendar-day precision; no precise per-page timestamp was captured.

## Implementable contract

The chapter follows the dust/solar-power chapter and precedes ice exploration. Its alert is an independently authored **SIMULATED PARTICLE ALERT**. A visible **TRAINING ALERT** label with an explicitly fictional/simulated journal explanation is an equivalent presentation; natural crew dialogue need not repeat the qualifier. The playable status is qualitative and fictional. Historical DONKI flare data does not determine this local warning, an astronaut dose, an event duration or a shelter benefit.

1. Read the local monitor. Show a plain-language particle warning and its simulated label. Background art or clear skies cannot establish particle conditions.
2. Compare rooms using the habitat's preplanned shelter designation and a simple protective-material diagram. Select the protected storm room; water stores and supplies explain a material-planning principle. Do not ask children to engineer an unvalidated shelter from a single barrel, a closed door or a material name.
3. Gather every crew member into the chosen room. A crew roster makes the consequence visible. Shelter is a team action, not merely selecting a menu answer.
4. Keep internal air circulation and carbon-dioxide removal available. The fan circulates the habitat's own air. It does not draw breathable air from Mars, create oxygen, remove radiation or replace a scrubber.
5. Permit a story-compressed wait/check only when the warning has been assessed, the protected room chosen, everyone gathered and air support retained. The concluding monitor says: **The simulated particle alert has ended. Background space radiation remains.**

The real principles behind steps 1-3 are NASA's [particle/instrument explanation](https://www.nasa.gov/humans-in-space/positive-negative-or-neutral-it-all-matters-nasa-explains-space-radiation/) (`rad-particles`) and [Orion shelter/materials handout](https://www.nasa.gov/wp-content/uploads/2015/11/np-2014-03-001-jsc-orion_radiation_handout.pdf) (`rad-shelter`). The implementation sequence, room layout, crew behavior and elapsed story time are authored game rules. NASA does not validate this fictional shelter.

The air-support condition follows [NASA's occupied-habitat ventilation requirements](https://www.nasa.gov/reference/6-0-natural-and-induced-environments-vol-2/) (`rad-ventilation`, V2 6107/6108). The scenario has no fire, toxic release or suited isolation; real ventilation procedures have such exceptions. Closing the shelter does not mean switching off the cabin circulation circuit.

Wrong-first actions should produce a short explanation and a visible correction. A lookout is not the planned protected room; gathering only one person leaves the roster incomplete. A restored state with disabled circulation must remove a life-support condition. The accepted playable panel only checks or restores circulation to ON, so repeated interaction cannot turn essential air support off. No mistake causes injury, a lost crew member, a lethal countdown or an irreversible supply trap. Reading, pausing, leaving the tab and retrying do not consume a radiation budget. A completed task may reward understanding once; it must not duplicate resources.

Suggested opening copy: **The panels are clearer. A separate simulated particle alert has arrived. Read the monitor and bring everyone into the protected storm room before the next outing.** Suggested circulation correction: **Keep our cabin air moving. The shield protects against particles; the air system handles our breathing air.**

Reviewed natural-voice alternative under the visible training label: **The particle monitor just lit up. This is a different danger from dust. Read the monitor, then bring everyone to our protected room and keep its ventilation working.** In that context, **The particle alert ended. Background space radiation remains.** is also acceptable closure.

## What the science quantities mean

Use three distinct ideas. A solar energetic particle event concerns a changing particle population from the Sun. Galactic cosmic rays are an ongoing energetic-particle background from outside the solar system. A solar flare also emits electromagnetic radiation, including visible light and X-rays; an electromagnetic flash, a CME and arriving energetic particles are related but different phenomena. [NASA's Solar Flares FAQs](https://science.nasa.gov/blogs/solar-cycle-25/2022/06/10/solar-flares-faqs/) supports the distinction (`rad-flare-em`). The chapter concerns a particle alert rather than a visible beam or weather front.

The [SRAG unit definitions](https://srag.jsc.nasa.gov/SpaceRadiation/FAQ/FAQ.cfm) (`rad-units`) distinguish absorbed energy per mass, in gray or rad, from quality-weighted dose equivalent, in sievert or rem. One Gy is one J/kg and 100 rad; one Sv is 100 rem, and one mSv is 0.001 Sv. Shared J/kg dimensions do not make Gy and Sv interchangeable. Different radiation fields require different weighting. Particle counts or flux, flare class, absorbed dose, dose equivalent and fictional game status must retain separate labels.

[NASA Marshall](https://solarscience.msfc.nasa.gov/flares.shtml) identifies flare class with X-ray brightness (`rad-flare-class`). [DONKI](https://ccmc.gsfc.nasa.gov/tools/DONKI/) catalogs separate FLR, SEP and CME events and identifies its information as research/prototyping quality (`rad-donki`). The no-dose conversion rule is a design inference: a class/event alone lacks the local particle spectrum, propagation, shielding geometry and tissue calculation. No new DONKI API event response was retrieved for this chapter.

## Shielding and intuition traps

- **A dark or dusty sky is not a radiation monitor.** Mars dust affects light available to solar panels; a solar particle event is a separate space-weather process. The separation is a conservative design rule drawn from the quantities' meanings, not a measured dust-to-radiation relationship. [NASA's dust article, section 5](https://science.nasa.gov/solar-system/planets/mars/10-things-dust-in-the-wind-on-mars-and-well-beyond/) supports the solar-power context (`rad-dust`).
- **The familiar lead blanket is not a universal space shield.** Material interactions can generate secondary particles. Hydrogen-rich material can be useful, but material, amount, energy spectrum, geometry and the radiation field matter (`rad-particles`, `rad-shelter`). No material always eliminates radiation.
- **Mars' atmosphere matters without making Mars Earthlike.** It changes the particle field and can generate secondaries; surface and spacecraft-cruise environments differ. The [primary Curiosity RAD paper](https://www.scienceintheclassroom.org/sites/default/files/research-papers/1244797.full_.pdf) supports this context (`rad-mars-atmosphere`). Do not copy an ISS, lunar, cruise or rover value into the outpost.
- **A useful solar-particle shelter does not solve GCR exposure.** Avoid an all-purpose shield bar, immunity, zero-radiation feedback or a permanently safe-dose claim (`rad-particles`).
- **A fan is part of life support, not radiation protection.** Radiation is not a gas that the fan blows away. Shelter occupancy still needs internal atmosphere control (`rad-ventilation`).
- **A health meter cannot be inferred from an event catalog.** More flares, an X-class event or a bright animation cannot become crew dose or a deterministic illness (`rad-donki`, `rad-flare-class`, `rad-units`).

The Orion handout is historical education/concept material. Its broad wording about UV and absolute wording about GCR shielding are not adopted. The reviewed game claim is limited to the shelter-planning and hydrogen-rich-material principles on page 2.

## Optional historical measurements

These two ledger entries come from Table 1 of Hassler et al., DOI `10.1126/science.1244797`. Both describe GCR conditions at Gale crater during Curiosity's first approximately 300 sols in 2012-2013 near solar maximum. Their uncertainty is preserved. They remain optional reading rather than numerical gameplay inputs.

| Ledger ID | Quantity | Published value | Restriction |
| --- | --- | --- | --- |
| `rad-rad-absorbed-2012-2013` | Tissue-like E-detector absorbed-dose rate | 0.21 +/- 0.04 mGy/day | Historical instrument/environment result. |
| `rad-rad-equivalent-2012-2013` | Quality-weighted dose-equivalent rate | 0.64 +/- 0.12 mSv/day | Derived quantity; not an astronaut organ or effective dose. |

The paper's extracted text sometimes loses the micro symbol or renders plus/minus as `T`; only the clearly labelled mGy/day and mSv/day Table 1 rows above are adopted. Do not copy other extracted numbers without checking their original unit typography. No event-specific SEP dose, mission-total extrapolation, subsurface multiplier or ISS comparison is imported.

## Source-reading record

Actual public retrieval used the web tool. Firecrawl calls failed before execution because the connected account had no available credits, so no account action or Firecrawl result was used. Some full-page responses were initially dominated by navigation; article body ranges were then opened/read. Search snippets alone were not accepted as evidence.

- `rad-particles`: full NASA article body read.
- `rad-shelter`: both PDF pages read as extracted text; page 2 shelter content adopted.
- `rad-ventilation`: cited sections and rationales fully read; the whole NASA standard was not read.
- `rad-units`: full FAQ read; only measurement definitions and unit table adopted.
- `rad-dust`: section 5 fully read; most other article sections inspected, closing section partly read. No video claim adopted.
- `rad-donki`: full system overview read; no new event query.
- `rad-flare-em`: full FAQ body read; linked videos not read.
- `rad-flare-class`: full article body read; linked media and papers not read.
- `rad-mars-atmosphere` and both measurement entries: full seven-page primary paper PDF text read, including methods and Table 1; no supplementary-file or cited-reference evidence adopted. The Caltech catalog confirmed DOI/title/authorship, but its attached PDF retrieval failed; a university-hosted copy also returned 403. The accessible linked primary paper is the evidence actually used.

## Validation checklist for integration

These are design acceptance checks, not a claim that the game route was tested by this research task.

- [ ] Scene/monitor visibly labels the warning simulated or training, the journal identifies the conditions as fictional, and the opening separates it from the earlier dust event.
- [ ] Assessing the monitor reveals a qualitative warning; there is no invented rad/Gy/mSv value, health bar, numerical shielding factor or medical threshold.
- [ ] Room selection uses the preplanned shelter evidence; a visually pleasant lookout gives a clear, correctable explanation.
- [ ] Every crew member must be present before the story advances.
- [ ] Occupied shelter needs internal circulation/CO2 support. Repeated interaction keeps support ON. A restored fan-off model state blocks waiting and allows recovery without injury.
- [ ] Monitor assessment, protected room, full roster and air support are each necessary. Repeated input cannot bypass or duplicate them.
- [ ] Pause, reading, tab blur and retry do not advance an exposure clock or leave stale crew/shelter state.
- [ ] Completion says the particle alert ended while background remains; no radiation-zero or guaranteed-safe-dose claim appears.
- [ ] Low previous supplies cannot make the protected room or basic air support unobtainable.
- [ ] Optional historical numbers retain their original units, uncertainty, instrument, location and observation period.
- [ ] Public CITATIONS.md contains every adopted source ID from the JSON, including the distinct records sharing the RAD paper URL.

Manual replay for a member: **Read the warning, try the lookout, follow the explanation to the storm room, gather everyone, check that the fan and air cleaner remain on, confirm the crew check, then read the monitor. Press E at the air panel again and confirm that support stays on. Explain why the shelter, fan and air cleaner do different jobs.** Repeat with a pause, tab switch and retry. Report those results only after running the actual game. A disabled-fan recovery is an automated model/restored-state check rather than a normal player action.

## Checks actually run for this deliverable

Source retrieval and article/section/PDF reading were performed as documented above. A Python validation passed for JSON parsing, all 11 required-field/unique-ID records, public HTTPS URLs without credentials/query strings, source-ID references, both historical value/unit pairs and absence of em dashes. Whitespace checks passed for both new files. No gameplay build, automated game test, browser replay, medical validation, dose calculation, commit or publication was performed by this task.

## Subsequent integrated-source review, 2026-11-15 UTC

A later read-only science review examined the actual radiation model/renderer, radiation and ice narrative, chapter handoff and radiation discovery cards. No blocking science claim was found. The accepted air-panel wording distinguishes the fan's mixing from the cleaner's carbon-dioxide removal. Visible monitor text identifies a simulated local alert, and both the concluding panel and journal retain background radiation. Room/material claims remain qualitative and explicitly uncalculated; secondary-particle caveats remain in the source ledger rather than becoming a numerical model.

The existing `node --test web/red-horizon/radiation-tests.mjs` passed all eight tests, including wrong-first rooms, physical crew arrival, ventilation checks, required monitor reading, pause, capped frame gaps, restored-state recovery and repeat-input protection. A separate read-only Node check passed for the radiation cards' source metadata, emitted canvas text, training intro, completion wording, ice handoff and sealed-air journal caveat. Its canvas stub checks text emission rather than visual readability. Browser play/readability and host tab-blur behavior remain for campaign QA. Only this owned research document was updated to make its manual replay match the accepted ON-only air panel.
