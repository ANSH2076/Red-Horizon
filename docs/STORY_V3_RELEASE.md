# Red Horizon expanded story v3: published release

**Published and independently HTTPS-verified, 15 November 2026.** Release: `red-horizon-story-20261115-r1`. Play: **https://voiddevs3.brenism.com/**. Permanent version: https://voiddevs3.brenism.com/versions/red-horizon-story-20261115-r1/. Artifacts: `output/red-horizon-story-v3/site`, adjacent manifest, browser ZIP and native YYZ. The adjacent deployment request is fulfilled; do not rerun this immutable release name.

The release implements the [expanded mission plan](superpowers/plans/2026-11-15-deep-mission-v3.md). Main https://voiddevs.brenism.com/, the published https://voiddevs2.brenism.com/ and earlier `/versions/` archives are preserved. The administrator-owned slot-3 current link now selects this release. Independent browser verification matched all 15 HTTPS files and startup to the tested artifact. Main and slot 2 retain their previous bytes.

## What changes for the player

- **An active arrival:** a loose beacon corridor targets 45 to 60 seconds of piloting, with recoverable missed gates and empty-fuel assistance. Leo welcomes the player immediately; Mira, Nia and Ari are visibly working nearby. Original crew portraits, scenery, atmospheric animation and procedural browser audio give the opening a stronger sense of place.
- **A crew story with reasoning:** one next crew action replaces shopping-style chore menus. Three correctable decisions ask the player to interpret inverter clues, compare matched plant groups and prepare people/supplies/weather before departure. Feedback explains a wrong choice and permits correction without treating agreement as a completed physical task.
- **Chapter 6.1, “Inside, together!”:** after the solar task, investigate a simulated particle alert, choose the planned storm room, call the crew and watch them arrive. Keep sealed-cabin ventilation and air cleaning working, confirm everyone inside, then read the local monitor's all-clear before continuing. Dust and particles are distinct; no astronaut dose or numerical shielding factor is simulated. Background radiation remains after the alert ends.
- **Science in the story:** 18 new short discoveries and 22 structured source records supplement the existing library. Curated OSD-37 API metadata supports an actual matched-control decision. NASA/DONKI facts retain URLs, IDs, retrieval dates, units and limitations. The notebook separates earned facts from an optional reference library and deeper reading.
- **An ending that remembers:** Leo's lamp, Nia's shared meal and growing notes, Mira's crew list and Ari's careful sample record return in four personal crew messages shaped by mission outcomes. These are written character messages, not a claim of recorded voice acting.
- **The complete mission remains:** battery delivery, cabin maintenance, greenhouse, circuit, leak/oxygen/heat, solar, radiation, ice workshop, dinner and health, communications, exploration/contamination cleanup, launch, Earth arrival and five-member credits.
- **Controls and replay:** completed on-foot rooms advance on approach to the door after readiness checks. Enter and keypad Enter work alongside E. Routine hints fade after the opening and remain configurable in the pause menu. Normal, Hard and Extreme change actual flight tolerances, supply margins and drilling geometry; stricter chapter ratings reward improved attempts without a forced retry count. New missions vary the underground map; Retry retains that mission’s knowledge and depletion.
- **Clean-route challenges:** the cargo yard and sample bay have visible lanes. Leaving the lane warns first; staying out too long restarts the local section. Normal/Hard/Extreme use 42/30/20-pixel half-widths and 5/3/1.7-second grace periods. The status represents fictional boot dust or tracer, not radiation dose or physical injury.
- **Latest ice rules remain:** one free scan per attempt, 200 planning credits, one fixed central base, branching pipes and a 26-pixel bore reveal radius. Retry keeps knowledge, depletion and banked ice while refreshing the intended attempt state. `VICTORY`, `Sufficient water has been obtained.` and `CONTINUE · E` celebrate collection; the workshop still melts and filters the ice before use.

## Inputs, state, outputs and manual replay

These checks describe how to assess the integrated behavior; their final artifact results are recorded in the evidence table below.

| Change | Inputs and state changes | Output and manual verification |
| --- | --- | --- |
| Guided arrival | A/D and Space steer and brake; actual position advances beacons and records assists. Touchdown enters surface play. | Fly, miss a gate, try empty fuel, pause and retry. Confirm recovery, no premature touchdown and Leo's welcome with four named crew visible. Carry the battery around cargo. |
| Three thinking decisions | Choose an explanation; attempts and corrections enter the journal. Correct reasoning still requires the chapter's equipment work. | Try panel cleaning before interpreting the inverter, choose the tallest plant, and suggest engines before checks. Read each correction, choose the supported response, then complete the real stations. |
| Radiation 6.1 | Walk to objects and press E once; monitor, shelter, physical crew positions, ventilation, headcount and all-clear gate progress. | Try an unsuitable room or leave early. Watch each crewmate reach shelter, keep cabin systems on, include the player in the headcount and read all-clear before using the ice hatch. |
| Ice workshop | Scans reveal knowledge; pipes spend planning credits; extraction spends power and banks ice. | Check one free scan, 200-credit start, fixed base, 26-pixel bore and victory Continue. Retry and confirm retained knowledge and banked ice. Protect drinking water while making ship oxygen. |
| Notebook, ending and presentation | Mission files opens earned facts/library/journal; completed outcomes select four ending messages. Mute and reduced motion adjust browser presentation. | Inspect an OSDR card's limits and Sources link. Leave reading open and compare timers. Reach Earth, cycle all four messages, test mute/reduced motion and replay. |

WASD/arrows move; one E or Enter press picks up, uses or starts/stops the contextual task. Escape pauses; R uses the applicable safe checkpoint or chapter retry. Reading must freeze simulation, and repeated inputs must not duplicate rewards, spending or committed launch supplies. Low supplies must retain a safe campaign continuation.

## Science and attribution

[OSD-37](https://osdr.nasa.gov/osdr/data/osd/meta/37), DOI `10.26030/zmwr-qf48`, was retrieved through the public metadata API on **2026-11-15 UTC**. Its [curated snapshot](../web/red-horizon/data/osdr-study.json) retains eight-day Arabidopsis flight/ground context, matched conditions, source-response and retained-field hashes, plus the metadata's naming and expression-file availability caveats. The fair-comparison decision uses that design. It does not infer crop yield, universal improvement in space or astronaut-health benefits.

The retained DONKI dataset `DONKI-FLR-2024-05-08_2024-05-12`, retrieved **2026-11-14**, supports a historical class comparison. Its 76 returned records and strongest X5.8 class do not drive the local particle alert, diagnose the inverter or calculate dose. Radiation sources and limits are in the [reviewed ledger](research/radiation-design-v3.md). Resource points, flight assistance, repair rates, pixels, harvests, filtration success and compressed waits remain authored game rules. NASA photographs retain their original credits.

The menu links a separate public [CITATIONS.md](../web/red-horizon/CITATIONS.md): **198 distinct URL/record pairs, 158 public URLs, zero uncovered URLs and 11 honestly reported historical metadata omissions**. These counts describe citation coverage, not an independent validation of every scientific statement. New v3 entries preserve required provenance; missing older metadata is not invented. [Engineering validation](design/engineering-validation-v3.md) and the [science catalog ledger](research/science-catalog-v3.md) explain the interpretations.

Existing [game credits](../web/red-horizon/index.html): Shreyans, mission direction/opening/integration; Aaditya, ice/water/oxygen; Sudarshan, greenhouse/exploration/Earth return; Ansh, cabin leak/air/heating; Muskaan, solar/tethered exploration. Coding assistance from Codex. Member source records remain under `web/red-horizon/members/` and `docs/design/stage5-integration-source.json`; original art and new adapters do not erase that provenance.

## Evidence and release handoff

Final acceptance is bound to the exact HTML and citations below. Packaging and publication evidence live beside the artifact, outside the public site.

| Evidence | Current status |
| --- | --- |
| Expanded source checks | **204 Node checks passed, zero skips**, plus **13 explicit engine checks**. Run record: `/tmp/red-horizon-final-source-tests.log`; engine harness separately executed. |
| Python checks | **40 tests passed**. Release tests use fixtures/mocked operational effects; this was not a deployment. |
| Science and citations | Seven focused catalog checks passed. Compiled citations cover 198 records/158 URLs with zero uncovered URLs and 11 historical omissions. Final citation SHA256: `2bd77616c9fbbedc71d916a4f36879644ccdfd447eb4a60fc0c18c36edc7340b`. |
| Final browser keyboard/mouse route | **68 checks passed:** 64 full-route, 3 focused controls, 1 final-citation check; 39 screenshots and zero game errors. Evidence: `browser-checks/results.json`, `controls-results.json`, `citations-final-results.json`. Actual inputs reach Earth, four crew messages, credits and replay. |
| Expanded native GameMaker/GML | Latest controls/difficulty/routes build: **202 assertions passed, zero failures** on runtime `2026.0.0.23`. All 66 native files are bound to `output/red-horizon-controls-native-v3/20261115T062705Z-native-s4z03wvi`. Twenty-two Draw fixtures and real X11 keyboard smoke passed before the final citation-only data refresh; unchanged GML/YY/TTF and evidence reuse are recorded explicitly. Earlier 132/168 proofs remain separate. |
| Ice conservation correction | Exact finite seven-unit stock and power now conserve at 60/30/20/4 Hz. Costs, goal and epsilon are unchanged; see [patch provenance](design/ice-conservation-v3.md). |
| Source commit, manifest and package | HTML SHA256: `6466c1a3a8dc534742c6425c3fa6b4b8c610b8d888ad823ccc2a8d36f3e3c0a1`. The final clean commit and archive hashes are in adjacent `manifest.json` and `package-verification.json`; its `ready` must be true. |
| Slot-3 publisher dry run | The publisher validates 15 public files for `red-horizon-story-20261115-r1` using `--check-only`. No privileged switch is performed by this check; prior evidence is preserved. |
| Administrator publication and independent HTTPS checks | **Verified live.** Administrator receipt: publisher exit 0/backend verified; archive installer exit 0. All 15 receipt file hashes match the manifest, prepared files and installed release. Independent checks matched all 15 root files and 15 permanent-archive files, correct mission startup, five archive indexes and 72 archived files. Evidence: `administrator-result.json`, `administrator-receipt-verification.json` and `public-verification.json`. |

The browser is a separately maintained port, not an official GameMaker HTML5 export. Browser procedural audio, decorative animation and reduced-motion presentation may differ from native; native core parity is being verified. Complete manual native keyboard/audio/RDP replay remains unverified unless separately recorded. Child playtesting, measured learning gains and average campaign duration remain unmeasured. Historical v2 or baseline counts must not be reused as expanded-build acceptance.

The final build and public hashes match. `publication_complete=true` and `ready_for_publication=false` record the fulfilled request. Public verification checks delivery and startup; the complete browser route was accepted on these exact bytes before publication. The [judging guide](JUDGING_GUIDE.md) provides the realistic 90-second opening-plus-blueprint demonstration.

## Completed administrator publication procedure

The following command identifies the completed release. **Do not rerun it:** the release name is immutable and already exists. Future releases require a new reviewed name and their own accepted artifact. The archive refresh command remains reusable after future publications:

```bash
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/publish_red_horizon.py \
  --host voiddevs3.brenism.com \
  --site /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-story-v3/site \
  --manifest /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-story-v3/manifest.json \
  --version red-horizon-story-20261115-r1

python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/prepare_version_archive.py \
  --output /var/lib/voiddevs/archive-preparation \
  --install
```

The administrator completed both commands and supplied stdout/stderr, the resolved current symlink, all 15 public HTTPS hashes and archive results in `output/red-horizon-story-v3/administrator-result.json`. The unchanged receipt's SHA256 is `0b92de97bddbc5af2a86e361e3a4654e8b422b5bf1cf1d62cba566887c93576b`. The developer compared it with the accepted manifest, prepared files, installed release and preserved main/slot-2/slots-4-and-5 current targets and index hashes. This records the completed administrator action; the development session performed no privileged switch and changed no game behavior.
