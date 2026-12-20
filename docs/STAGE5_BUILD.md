# Stage 5 prototype handoff

Ansh's authorized assignment: Mars pressure leak / oxygen recovery / heating. Design and API: [ansh-stage5.md](design/ansh-stage5.md). Source is isolated on `ansh/design`; Task owns merging and the production release.

## Inputs, state, outputs

WASD/arrows move. E picks up or uses nearby equipment; hold E at the hull leak and heater insulation. Escape pauses, R restores the latest safe checkpoint. Browser touch controls provide the same inputs. Looking at help or leaving the tab freezes the mission.

The patch seals the leak. A mixed-gas reserve restores cabin pressure separately from oxygen. Oxygen generation spends water and battery charge; the heater spends battery charge. They share a circuit: selecting one stops the other. Automatic cutoffs avoid needless consumption. Standby restores battery charge; safe checkpoints retain recoverable supplies. Invented suit-safe floors prevent a lethal countdown. A late heating checkpoint cannot overwrite a recoverable earlier state if oxygen is too low.

The room shows the leak stopping, the installed patch, restored air, oxygen bubbles, active wiring, warm heater fins, and a ready hatch. One relevant status bar appears above the room; water/power indicators appear beside the equipment using them. All numbers and rates are fictional status values, not physical units.

The carried item now names and depicts **Kapton tape + epoxy sealant**, inspired by a NASA-recorded hull-pinhole repair. The oxygen device is the **Oxygen Generation Assembly (OGA)**; the heater task secures an **MLI-inspired thermal wrap**. Five successful tasks unlock short NASA discoveries with optional deeper reading and source links. New state fields are `discoveries`, `discoveryId`, and `discoveryTime`; resource rules and repair inputs are unchanged. See [source findings and integration copy](design/stage5-nasa-repair-research.md).

## Manual playthrough

1. Enter the habitat and collect the Kapton tape + epoxy seal kit at the lower left. Press E.
2. Walk to the hull pinhole in the upper right. Hold E until sealed; “Leak detective!” appears with the NASA fact. Choose Explore the science to pause and read more, or keep playing.
3. Visit the upper-left air reserve and press E.
4. Visit the oxygen generator on the right and press E. Watch water and battery decrease while oxygen rises; let its automatic cutoff save power.
5. Visit the center heater, hold E to fix its insulation, then press E to warm the cabin. Observe that heating takes the oxygen circuit's power.
6. Visit the lower-right crew hatch when ready and press E. The short ending explains the result.

Also try an interrupted repair, E away from equipment, an early refill, Escape, the help modal, changing tabs, and R at each saved checkpoint. No task should activate remotely and no resources should drain while paused.

Oxygen and heat facts unlock at usable recovery, so a quick finish still earns all five discoveries. Repeated interactions do not duplicate them. In the browser, the ending's science button opens the complete earned journal. Native H opens notes, Left/Right selects an earned discovery, and Tab expands its explanation. Retry keeps discoveries already earned.

## Source and artifacts

- `web/stage5/stage5.js`: DOM-free model and agreed exports.
- `web/stage5/stage5-draw.js`: read-only room/equipment/status rendering; **no player, carried patch, or context prompt**. The integration host draws those.
- `web/stage5/main.js`: standalone input, actor, prompt, pause, and checkpoint host. Task's shared host replaces it in the merged game.
- `game/Stage5Leak/Stage5Leak.yyp`: separate GameMaker LTS 2026 GML Code project. Standard Create/Step/Draw/CleanUp events; `stage5_state`, `stage5_use`, `stage5_update`, `stage5_objects`, and `stage5_prompt` support native integration. `stage5_draw` is the standalone renderer and includes its actor/menu.
- `web/stage5/science-sources.json`: NASA URLs, page record IDs, retrieval dates, qualitative units, and gameplay interpretations. No numerical NASA dataset is imported.
- `output/stage5/site/index.html`: standalone browser port, usable as a local file.
- `output/stage5/stage5-browser.zip`: public static files only.
- `output/stage5/Stage5Leak.yyz`: importable native GameMaker source archive.
- `output/stage5/manifest.json`: source/static hashes, deliberately **outside** the public site folder.

The browser artifact is a separately maintained port, not an official GameMaker web export. Native art uses code-drawn shapes and the included DejaVu Sans font with its license; browser art is code-drawn with system fonts. No third-party game characters or imagery are copied.

## Reproduce checks

```
/opt/homelab-browser-tools/node/bin/node --test tests/stage5-tests.mjs
python3 tools/prepare_stage5.py
python3 tools/package_stage5.py
/opt/homelab-browser-tools/node/bin/node tools/test_stage5_browser.mjs
git diff --check
```

The native project can be imported in GameMaker and run normally. This VM also has Task's approved shared build helper; pass Ansh's explicit project and output so it does not change Task's project:

```
python3 /srv/gamedev/projects/task/junior-astronaut-mission-trainer/tools/build_lunar_mvp.py \
  --project "$PWD/game/Stage5Leak/Stage5Leak.yyp" \
  --output "$PWD/output/stage5/native" --test
```

The helper's legacy artifact filename is `lunar-mvp-native.zip`; its `build.json` identifies Stage5Leak correctly. Output artifacts are ignored by Git; reproducible source and instructions are tracked.

## Checks actually run — 2026-11-14 UTC

- Fourteen Node behavior tests pass, including unsafe-checkpoint recovery, earned/duplicate discovery guards, source metadata, and fact rewards before automatic machine cutoff.
- Official GameMaker runtime `2026.0.0.23` Linux compilation passes. Twenty-two native mission assertions pass under Xvfb, including repair guards, costs, pause, safe recovery, discovery rewards, and quick completion. Final logs: `output/stage5/native/20261114T124914Z-native-4oz5tse7/`.
- Thirteen standalone browser checks pass with real keyboard/mouse control; zero browser errors. Covers the full mission, held input, Retry, earned source cards, expanded reading pause, the ending's five-card journal, blur, and a small landscape viewport. Results and nine screenshots: `output/stage5/browser-checks/`. Room, discovery card, and optional reading screenshots inspected visually.
- Browser and GameMaker source archives pass ZIP integrity checks. JavaScript syntax and `git diff --check` pass.
- The shared preview tool could not connect (`ERR_CONNECTION_REFUSED` twice); installed Chromium was used for browser QA. Native assertions were run; an RDP/manual native UI playthrough and audible output were not tested.

## Deployment ownership

The requested optional standalone destination is `voiddevs2.brenism.com`. Task's ratified primary plan integrates this chapter into `voiddevs.brenism.com`. Deliver the versioned static ZIP plus its external manifest to the PVC/hosting administrator. They stage an immutable release, verify hashes, and switch the approved routing pointer. This session does not change root-owned web roots, DNS, TLS, infrastructure credentials, or Task's active release. Public deployment status is reported separately from local verification.
