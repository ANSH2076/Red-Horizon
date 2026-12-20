# Finite ice conservation correction

Task integration correction, 15 November 2026. The approved source remains Aaditya commit `408bff2caa960a30a1db7deca8e67807a2988825`; this small local correction is recorded separately from that upstream source.

At 60 Hz, rounding every inventory change to eight decimal places could exhaust connected pockets totalling exactly seven units while crediting only `6.99999551`. A different exact-power route removed more ice than it credited. The remaining power did not repair the missing stock. This is numerical loss, not a difficulty rule or NASA measurement.

The responsible helper now clamps to nonnegative values without quantizing each update: JavaScript `Math.max(0,n)` and GML `max(0,_v)`. Costs, capacities, goal seven, epsilon, scan allowance, reveal radius and planning credits are unchanged. No refund or supply grant is added.

Changed Task-local files: `web/mars-ice/pocket-driller.js`, its integrated member copy, `native/mars-ice/pocket_driller.gml`, and the native game's imported copy. The web provenance retains the original upstream SHA256 alongside the corrected local SHA256; native provenance records the same distinction.

Input: connected finite pockets and a 1/60-second timestep. State changes: transfer the exact bounded amount from pocket stock and power into collected ice. Output: exactly seven units satisfies the unchanged goal, without losing or creating stock. Repeatable checks are in `terrain-tests.mjs`; native acceptance repeats finite-stock conservation. Manual check: collect from finite deposits, compare depletion with credited ice, and confirm the victory card at seven; retry must preserve the same depleted map.

The failing reproduction was observed before the helper changed. Final acceptance counts and native log paths are recorded with the release evidence after the integrated checks run.
