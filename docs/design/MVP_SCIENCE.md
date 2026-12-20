# Lunar MVP science and simplification notes

This is a curated NASA reference snapshot retrieved on **2026-11-14**, not live telemetry. Lantern Base, its crew, its fault and repair story, its action turns, and its resource balance are fictional. The technology example comes from ISS life support; it does not establish a validated lunar habitat design.

The game exposes the same four records through `mission_facts()` and `datafiles/science_sources.json`. Each record includes a source, record identifier, retrieval date, units, and gameplay interpretation. The source evidence was read during this task's source review; no runtime network request is needed.

| Fact | NASA source and record | Units | Gameplay interpretation |
| --- | --- | --- | --- |
| Oxygen generation can split water using electricity; separate air revitalization equipment removes carbon dioxide and trace contaminants. Ventilation and cabin pressure also matter. | [Environmental Control and Life Support Systems](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/) (updated 2025-04-04); record: `ECLSS: Oxygen Generation System; Air Revitalization System` | Qualitative technology description | Restoring oxygen generation does not finish the cabin-air checklist. The crew separately checks carbon-dioxide removal and ventilation. |
| Lunar gravity is approximately one-sixth of Earth's. | [Moon Facts](https://science.nasa.gov/moon/facts/); record: `Moon Facts: lunar gravity (one-sixth of Earth)` | Dimensionless gravity ratio, approximately 1/6 Earth | The supplies check and research log explain that objects still fall. Player movement does not simulate lunar mechanics. |
| The Moon's extremely thin exosphere is not breathable. | [Moon Facts](https://science.nasa.gov/moon/facts/); record: `Moon Facts: Atmosphere` | Qualitative atmosphere description | Explains the need for a sealed cabin and life support. The game calculates no leak rate, oxygen concentration, or survival time. |
| Direct Earth-Moon signal travel is approximately 1.28 seconds one way, rounded to 1.3 seconds in child-facing text. | [NDE Needs to Enable Deep Space Exploration](https://ntrs.nasa.gov/api/citations/20240007214/downloads/NDE%20Needs%20to%20Enable%20Deep%20Space%20Exploration.pdf); record: `NTRS 20240007214: COMMUNICATION LIMITATIONS` | Seconds, one way | The game's 2.6-second reply is a compressed simulated exchange. Actual distance, routing, and human response affect real exchanges; this timer is not an exact measured latency. |

Every row was retrieved on **2026-11-14**. These are educational facts from web pages and an archived NTRS document, not an imported time series or operational dataset. No DONKI event or astronaut radiation dose is used or calculated.

## Fictional balance and player choices

The `oxygen` property retains its existing code name for UI compatibility. Its values **58, 76, and 92 are game status points**, never oxygen percentages, measured gas concentration, pressure, health, or real remaining air. Power slots, two oxygen reserves, action turns, and star thresholds are also invented balance values. Reading time never drains these resources. No percentage sign should accompany the air status display.

After inspecting the fault, the player can redirect lab power to oxygen generation. That preserves both reserves and pauses research until the crew restores the solar connection. Alternatively, using one stored reserve keeps research powered while consuming a reserve. The crew's fictional solar repair restores power for both systems. These actions describe outcomes without teaching operational electrical or life-support repair procedures.

One star is awarded for completing the handover, one for saving research, and one for leaving both reserves ready. A spent reserve can be replenished after solar power is restored. The dialogue explicitly says replenishment uses water, power, and crew time. Those costs are compressed into one story action; the game does not track those physical quantities or claim instant real oxygen production.

Sending a message starts a **2.6-second simulated quick-reply timer**. The countdown affects communication only and spends no mission action turns. A human reply is separate from physical signal travel. No live connection is made.

## Inputs, state, outputs, and manual verification

`mission_facts()` takes no inputs and changes no mission state. It returns an array of four fact structs with `title`, `body`, `source_name`, `url`, `record_id`, `retrieved`, `units`, and `interpretation`. The JSON file preserves the same records for inspection and packaging.

To verify the science and choice feedback manually:

1. Open the facts display and read the four cards. Confirm sources, dates, units, and game interpretations are available. Check that the lunar gravity and atmosphere cards agree with the linked NASA page.
2. Start a mission, land, meet Mira, and inspect the habitat. Confirm the air meter says status points and has no percent sign. Wait while reading: its value and reserves must stay unchanged.
3. Choose redirected power. Research pauses, reserves remain at two, and repeated clicks spend nothing. Have the crew restore solar power, then finish research.
4. Retry and choose a reserve. Research stays powered and reserves become one. After solar restoration, optionally replenish the reserve and read the explanation about water, power, and time.
5. Send the Earth message. The dialogue explains about 1.3 seconds of signal travel each way and extra human response time. The quick simulated reply arrives after roughly 2.6 seconds of unpaused play; air status and action turns do not fall while waiting.
6. Try departure before the checklist is complete. It must wait for solar power, cabin air, supplies, Earth's reply, and Mira's handover. Complete the checklist and optional goals to earn three stars on either route.

The GML self-check suite now covers early-action guards, both choice routes, repeated actions, optional reserve replenishment, paused research, communication waiting, completed-state protection, retry isolation, and required fact metadata. Compile/runtime results are recorded in the implementation report after the integrated runner executes; editing these notes does not itself establish a runtime pass.
