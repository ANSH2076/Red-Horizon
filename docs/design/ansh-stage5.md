# Stage 5 — A little breathing room

Status: **isolated implementation authorized; integration owned by Task**. On 2026-11-14 Task's session relayed the owner's ratification, “merge both. also amongus like 2d first player”. This replaces the earlier design-only hold for this assigned scope only. Existing designs and prototypes remain intact.

Ansh owns the Mars pressure-leak, oxygen-restoration, and heating chapter (5 / 5.1 / 5.2). Use original Among Us–style top-down/cutaway characters and physical station tasks, not a first-person camera. Ages 7–9 are the primary target. Keep play sparse, forgiving, and almost entirely visual.

Latest content refinement: use NASA-documented **Kapton tape + epoxy sealant**, **Oxygen Generation Assembly (OGA)**, and an **MLI-inspired thermal wrap**, with short discoveries earned after repairs. Ansh requests approachable facts for roughly ages 7–15 and optional deeper reading. Evidence, limits, copy, and the additive interface are in [stage5-nasa-repair-research.md](stage5-nasa-repair-research.md).

## Play and interface

One 960×540 habitat. WASD/arrows move the astronaut; E picks up/uses nearby equipment, hold E seals/repairs; Escape pauses; R retries the latest checkpoint. Root integration owns shared movement and camera. No jumping in cabin play. Blur and pause freeze resources. No lethal countdown.

1. Carry a patch from the kit to the visibly leaking seal, then hold E to seal it.
2. Visit the pressure station to release a stored mixed-gas reserve; oxygen generation alone is not a cabin-pressure repair.
3. Use the oxygen generator: it consumes water and battery charge. The nearby display previews this cost.
4. Repair the heater insulation and switch the shared power circuit to heat. Heat and oxygen generation compete for power; only one runs at a time.
5. Once pressure, oxygen availability, and warmth are restored, leave through the crew hatch. Clear visual reactions and a short debrief explain the result.

The normal HUD shows one currently relevant status; water and battery appear beside the station using them. Help and science notes are optional outside normal play. Minimal prompts include “Patch”, “Hold E”, “Air”, “Warm”, and “Ready”. Safe resource floors represent the suited crew's protection, not a physical habitat equilibrium. Standby charging and checkpoint retry prevent permanent resource traps.

## Shared module contract

`web/stage5/stage5.js` exports:

- `createLeakState()` returns a new serializable state with phase, paused, time, pressure, oxygen, temperature, water, battery, leakSealed, patchCarried, sealProgress, pressureRestored, insulationFixed, heaterProgress, mode, prompt, message, messageTime, checkpoint, allStable.
- `updateLeak(state, dt, input, player)` mutates/returns that state deterministically; no DOM or player movement. Capped finite positive dt; no progress while paused or complete. `input.use` is held E. This function does not consume edge-triggered `input.interact`.
- `interactLeak(state, player)` consumes one deliberate E press, returning `{handled, action}`. Proximity and sequence guards apply. The caller invokes this once per input edge.
- `LEAK_OBJECTS`: keyed coordinates `pressureStation(240,200)`, `patchkit(180,380)`, `leak(730,180)`, `oxygen(735,350)`, `heater(470,350)`, `exit(860,450)`. Player x/y are feet-center coordinates.

An optional `drawLeak(ctx, state, player, time)` in `stage5-draw.js` renders the cabin and its equipment; it never changes mission state or moves the player. Root may reuse or replace this renderer. Phase values are leak/air/heat/complete. Checkpoints change after durable progress so the host can snapshot plain state. All resource values are normalized **invented game status 0–100**, not oxygen concentration, kPa, degrees Celsius, liters, or watt-hours.

## Files and integration

Browser port: dependency-free `web/stage5/` ES modules and a standalone entry page. Native counterpart: separate `game/Stage5Leak/` GameMaker LTS 2026 GML Code project with standard Create/Step/Draw events, stage-specific scripts, and its own resource metadata. Task integrates modules and shared metadata; Ansh edits no other member folder.

Stage the static browser artifact in ignored `output/stage5/site/`, with the archive and SHA256 manifest outside the public folder. The browser artifact is a separately maintained port, **not an official GameMaker export**. The combined production demo belongs at voiddevs.brenism.com; voiddevs2.brenism.com is an optional isolated preview subject to the hosting administrator's release. No infrastructure or credential changes are part of this work.

## Science provenance

Qualitative source: [NASA ECLSS reference](https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/), record identifier: page slug `environmental-control-and-life-support-systems-eclss`, retrieved 2026-11-14 UTC, page updated 2025-04-04. Units: not applicable, qualitative reference. Interpretation: pressure management, oxygen production, water recovery, and air cleaning are distinct jobs; electrolysis splits water to produce oxygen. The game links its oxygen action to water and power costs. CO2 removal remains a separate unmodeled system; the game does not claim oxygen addition removes CO2.

Thermal context: [NASA Basics of Space Flight, Chapter 11](https://science.nasa.gov/learn/basics-of-space-flight/chapter11-4/), record identifier `chapter11-4`, retrieved 2026-11-14 UTC. Units: not applicable, qualitative reference. Interpretation: insulation limits heat transfer and heaters need energy. A fictional damaged habitat needs both a seal/insulation repair and heating; this is not a heat-transfer or astronaut-health calculation.

The simulation imports no numerical NASA dataset. The later science-discovery update includes one historical measurement in a fact card: the approximately **2 mm** Soyuz MS-09 hull hole described in NASA's FY2020 report, section LSO-9. Its source, event date, retrieval date, units, and interpretation are recorded in the linked research note and source JSON. It is not a game leak-rate input. Resources, timing, reserve capacity, simplified cooling, recharge, and this Mars failure sequence remain invented game rules. Do not portray oxygen as total cabin pressure, cold as radiation emitted by Earth, dust as a radiation event, or the fictional Mars failures as verified NASA mission records.

## Manual acceptance after implementation

Walk to each task; an out-of-range E press must do nothing. Carry the patch, interrupt a hold repair and retry, then complete it. Filling before sealing must be rejected. Observe pressure recovery from the reserve, water/battery loss during oxygen generation, and battery loss during heating. Switching to heat must turn oxygen generation off. Pause or change tab and verify no resources change. Retry restores a safe progress checkpoint. Complete the sequence through the hatch, and verify the end state explains the coupled costs with minimal text. Root integration must exercise the same module through real controls.
