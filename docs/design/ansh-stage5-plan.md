# Stage 5 Leak Implementation Plan

Goal: playable isolated Mars cabin repairs that Task can integrate without changing other member files.

Spec: [ansh-stage5.md](ansh-stage5.md). Architecture: deterministic ES-module model, read-only canvas renderer, thin standalone input; matching stage-specific GML. No dependencies or external asset downloads. Existing registered `ansh/design` branch is the isolated workspace. Execute inline; no agents.

Global constraints: GameMaker LTS 2026 GML Code; 960×540 cabin; WASD/arrows, E/hold-E, Escape, R; top-down original characters; minimal text; pause freezes simulation; no lethal countdown; NASA provenance; browser port labeled honestly. Task owns integration and administrator owns deployment.

Review focus: repeated E edges must not duplicate reserve fills; held E must stop when out of range; invalid/large dt must not drain reserves; depletion must permit recovery; completed/paused state must remain stable.

## 1. Model and behavioral proof

Files: `web/stage5/stage5.js`, `tests/stage5-tests.mjs`.

- [x] Write behavioral tests for proximity/sequence guards, interrupted repair, reserve vs oxygen separation, water/power costs, shared circuit, pause/invalid dt, depletion/retry checkpoint, and completion through the exit.
- [x] Run with `/opt/homelab-browser-tools/node/bin/node --test tests/stage5-tests.mjs`; verify a missing-behavior failure first, implement the agreed exports, then pass the suite.
- [x] Send exact source paths and API to Task for integration.

## 2. Playable room and native counterpart

Files: `web/stage5/stage5-draw.js`, `index.html`, `style.css`, `main.js`, `science-sources.json`; `game/Stage5Leak/`; `tools/prepare_stage5.py`.

- [x] Draw an original cutaway cabin and astronaut, equipment, leak, repairs, and one contextual status. Keep information dense views in optional help/notes only.
- [x] Implement guarded input edges, held use, checkpoint snapshots, pause/blur, keyboard/touch controls, and a concise finish screen.
- [x] Generate isolated GameMaker metadata from official templates; implement standard-event GML with the same rules and manual sequence. Compile using the approved installed native runtime; retain logs.
- [x] Exercise real browser controls through repair, pressure reserve, oxygen, heater, retry, pause, and completion. Inspect screenshots; record failures and actual checks.

## 3. Package and handoff

Files: `tools/package_stage5.py`, `docs/STAGE5_BUILD.md`, ignored `output/stage5/`.

- [x] Package a standalone static artifact and GameMaker source archive; write SHA256 provenance outside public files. Verify archive integrity and source/artifact consistency.
- [x] Run model checks, native build/checks, browser playthrough, and `git diff --check` on final sources.
- [ ] Commit only Ansh's intended design/stage files on `ansh/design`, send paths/commit and actual checks to Task, and hand the versioned static artifact to the administrator. Confirm the deployment if access is provided; otherwise explicitly report it pending without modifying root-owned infrastructure.
