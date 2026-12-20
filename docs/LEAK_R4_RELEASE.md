# Red Horizon hands-on life support revision

Candidate: `red-horizon-story-20261115-r4` for https://voiddevs3.brenism.com/. R3 remains published until the administrator installs this new immutable release. Output: `output/red-horizon-leak-v3/`; native evidence: `output/red-horizon-leak-native-v3/`.

This integrates Ansh's approved source `f90642544a4a6d05fcf17bb2f2dfe32de4da7d6f` into the active browser `web/red-horizon/campaign.js` and native `game/RedHorizon/RedHorizon.yyp`. It does not substitute the standalone demo or update only the retired bridge. The [integration plan](superpowers/plans/2026-11-15-stage5-campaign-integration.md) records file ownership and proof requirements.

## Inputs, state and manual verification

| Task | Input and state change | Visible result and repeatable check |
| --- | --- | --- |
| Diagnosis | Inspect three sites; the seeded fault and nearby hiss guide the search. | Inspect innocent sites, find the fault, then collect the named seal kit. |
| Hull repair | Move the patch into alignment, fit it, secure three tabs and test pressure for four game seconds. | Waiting or the old generic seal puzzle cannot repair the hull. A verified trace briefly celebrates, then clears. |
| Oxygen | Connect water, separate O2/H2 paths and trigger three batches inside the green band. | Each good batch costs 3 water and 4 battery for 12 oxygen game points. Mistakes spend supplies without creating oxygen; idle time creates none. |
| Heating | Hold E to secure MLI; connect a sensor, choose OFF/LOW/BOOST and lock in green. | Crossing green alone cannot complete the thermostat task. Overheating trips the heater; Retry recovers safely. |
| Reading and audio | Continue explicitly dismisses an earned card; mute/pause/journal gate sound. | All five cards remain readable with cached NASA photos and credits. Retry retains unread discoveries. Oxygen bubbles, heater hum and ready/trip cues are original game effects. |
| Handoff | Walk to the hatch after current air, oxygen and warmth plus all manual tasks are safe. | The campaign continues to solar and later chapters, Earth recovery, the sample lab and scrolling five-member credits. |

The finite emergency cabinet raises entry stocks to at least **12 water / 28 battery** once, records the addition and preserves higher carried stocks. It supplies three oxygen batches plus heat and an error margin. No standby recharge or repeated Retry grant is introduced. These quantities, timings and status bars are invented game balance, not NASA procedures or physical concentrations.

Photo metadata remains separate from fact provenance. The Soyuz photo shows the spacecraft, not the hole. Thermal blankets retain heat; they are not electric heaters. The existing five independent R3 photo moments remain separate from these five earned task cards. Full sources are available through the game's menu in `CITATIONS.md`.

## Acceptance and publication

Source integration commit `2aee994aa60523a4a5423a4bca658598f609292d` is pushed to origin and Forgejo, with a separate verified receipt sent to Ansh before publication. The functional import remains pinned to `f906425`; Ansh's later standalone intro-label correction changes no game, photo or audio content.

Source integration has passed **242 merged Node checks**, **33 Python release/citation checks**, the focused native-controller regression and the named-export bundler regression. The official GameMaker runtime `2026.0.0.23` compiled the integrated project and passed **196 focused native assertions, zero failures**. Final native evidence is `output/red-horizon-leak-native-v3/20261115T095638Z-native-2ilfzufn/`, with all 102 source files unchanged during compilation and bound in `native-source-hashes.json`. All **30 native render fixtures** passed, including the three task panels and five earned photo cards. The old synthetic ending fixtures now construct R3's existing homecoming state; this changes test setup only.

The actual keyboard/mouse browser route passed **103 checks, with 63 screenshots and zero browser errors**, through all chapters, Earth recovery, four visible crew rescues, celebration, three lab findings, scrolling credits and replay. It verified all three startup difficulty profiles, one full Normal mission, diagnosis, patch/tabs/pressure trace, mixed-air reserve, three charged oxygen batches, held-E insulation, sensor/power/thermostat, five explicitly dismissed Stage 5 cards, 45-game-second reading freezes, Retry/journal preservation and the safe solar handoff. All five independent original photo moments also appeared. Browser index SHA256: `2d75c8878b4ff091b47cf202d60971d44e9d1d667d3be743c67ed825e3c064f2`.

The first browser run closed unexpectedly after 74 passing checks with no recorded game errors. Its evidence remains in `browser-checks-interrupted-1/`; the accepted replay completed with a normal browser exit. Two previously stale solar tests were migrated to R3's existing physical plug controls; solar production code was not changed. Native fixture setup was updated for the existing homecoming state, and the final native render run passed without the earlier X11 harness. No gameplay changes were made to solve these test-fixture issues.

The final citation ledger has **211 records, 170 public URLs and zero uncovered URLs**, retaining six historical metadata omissions explicitly. `CITATIONS.md` SHA256: `9a2c388e2f3031322d3087ab2b756041a2ffd3f6e42d90b3aad4bd77683bd6c7`. A focused menu/citation check binds the final provenance data to the unchanged accepted HTML. Photo and fact sources remain distinct.

Source integration is a separate milestone from publication. The adjacent `deployment-request.json` is the final readiness/hash gate; a merge or successful compile does not mean R4 is live. Its final package record binds the clean source, browser ZIP, native YYZ and the acceptance evidence. Native physical-speaker output and a complete native manual replay are not claimed. The existing PVC thread is no longer available through this session's tools, so this concrete request remains the administrator handoff.

## Administrator procedure

Publish only when `output/red-horizon-leak-v3/deployment-request.json` has `ready_for_publication=true`, using its exact immutable source and hashes. The administrator runs these commands without rebuilding:

```bash
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/publish_red_horizon.py \
  --host voiddevs3.brenism.com \
  --site /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-leak-v3/site \
  --manifest /srv/gamedev/projects/task/junior-astronaut-mission-trainer/output/red-horizon-leak-v3/manifest.json \
  --version red-horizon-story-20261115-r4

python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/prepare_version_archive.py \
  --output /var/lib/voiddevs/archive-preparation \
  --install
```

Return both exit codes, the resolved slot-3 current target and trusted-HTTPS public manifest hashes. Preserve R3 and all prior releases. Do not rerun the immutable version after successful publication. The developer session has `NoNewPrivileges=1`; the root-owned switch remains an administrator action.
