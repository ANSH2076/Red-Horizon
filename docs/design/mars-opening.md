# Red Horizon: playable opening

Historical opening design. The subsequent full-campaign scope, single-press controls, member integrations and separate slot-2 release supersede the older controls and Stage 5 ending below. See [FULL_MISSION_HANDOFF.md](../FULL_MISSION_HANDOFF.md) for current behavior. Earlier versions remain preserved.

Task confirmed Mars and authorized building and hosting the first one or two stages at https://voiddevs.brenism.com/. The latest direction replaces the dashboard approach: full-screen, cinematic, sparse symbolic UI, direct character control, readable original pixel characters, physical tasks, and forgiving play for ages 7–9. GameMaker LTS 2026/GML remains the native project. The approved browser-port route remains available while official GameMaker web export authorization is absent.

## Owner correction: merged top-down demo

Task subsequently approved Ansh's isolated Stage 5 implementation with: **“merge both. also amongus like 2d first player”**. This supersedes the side-view walking/jumping convention below: astronaut play is now a single-player Among Us-like top-down/cutaway view with original characters, WASD/arrows movement, E/hold-E tasks, Escape pause, and R checkpoint retry. The short piloting introduction retains its own landing view. Opening and leak/oxygen/heating chapters join one continuous demo at the main hostname. Ansh builds his stage in his registered folder/branch; Task integrates a reviewed module and coordinates shared project metadata. A second domain is not required for integration. Original side-view artifacts remain rollback references; no live release is overwritten in place.

The first shared top-down area is a 960x540 cutaway habitat/surface view. The opening delivers power and repairs cabin equipment through proximity/carry actions; the next room introduces the Stage 5 pressure/oxygen/heat problem. Keep the view sparse, show current physical tasks, and hide source details behind the optional pause menu. Shared player coordinates are feet-center; modules own only their stage state, object layout, task guards, and resource rates.

## Opening and controls

One quiet title screen over a huge Mars horizon. Start immediately enters a short atmospheric descent. The player steers a small upright lander with A/D or Left/Right and pulses its engine with Space. A brief booster fault creates the hook; an assisted flare and nearby wide landing zone keep it approachable. Two landing zones offer a physical fuel/distance trade-off: the nearby backup pad saves fuel but leaves a longer trip; the pad by the habitat costs an extra powered traverse.

After touchdown the view becomes a fixed top-down Mars yard, followed by a cutaway habitat. WASD/arrows move in four directions at a normalized speed. E picks up/sets down/uses nearby equipment; hold E performs a repair. There is no foot jump. Context prompts appear beside reachable objects, one at a time. Escape pauses. R retries the current checkpoint. Mouse clicks start/pause/retry; keyboard is sufficient for all gameplay.

Stage two: carry a battery from the lander around physical equipment crates, connect it to an airlock power socket, enter a pressure-safe habitat, collect an air-system spare, and install it in the cabin air unit with a visible hold interaction. Battery power can support bright walking lights or the air system, not both; the player physically reroutes power. Emergency floor strips remain lit. Restoring cabin air brings the crew out to greet the newcomer. Their lower-right doorway connects to Ansh's approved Stage 5 chapter.

Stage five: collect a patch, seal a hull leak with held E, refill mixed cabin gas, generate oxygen with a visible water/power cost, fix heater insulation, and warm the cabin using the same exclusive power circuit. Pressure, oxygen, temperature, water, and battery remain distinct normalized game statuses. Only the relevant condition and nearby station costs are displayed. Pause freezes both models. Checkpoints preserve recoverable resources; a depleted unsafe heater state cannot overwrite the earlier water-bearing checkpoint. A stable cabin still requires physically using the crew hatch to complete the merged demo.

Use color plus silhouettes, arrows, motion, and recognizable equipment; avoid information-heavy screens. Show only the currently relevant resource and a small contextual key hint. Narrative lines stay short and skippable. Facts are optional, contextual, and sourced from the pause/credits screen. No live telemetry or astronaut radiation dose is claimed. Fuel, battery, physics, and task timing are game balance values. Habitat equipment is fictional, inspired by real life-support technology.

## Shared browser integration contract

Browser source: `web/red-horizon/`. No framework, bundler, remote CDN, account, or external game dependency. Native source: `game/RedHorizon/` maintained separately and described honestly; browser output is not an official GameMaker export.

`engine.js` exports `Game`, `WORLD`, `PADS`, `PLATFORMS`, `TOPDOWN`, and `OBJECTS`. `new Game()` initializes title. Methods: `start()`, `update(dt, input)`, `interact()`, `retry()`, `togglePause()`, and guarded `finishLeak()`. Inputs are booleans `left,right,up,down,thrust,interact,use`; main provides edge-triggered interaction and held use. `Game.state` is a plain data object for renderer and readonly QA. `stage5-bridge.js` coordinates Ansh's unchanged `createLeakState/updateLeak/interactLeak` model with shared movement, pause and safe nested checkpoints. The reviewed model/renderer are copied from approved commit `9f5fa7cc5b1412fe9fdfaf2659facf4833a9c719`, also cherry-picked into Task's branch for attribution.

State minimum: `phase` (title/descent/surface/interior/complete), `paused`, `time`, `phaseTime`, `ship` {x,y,vx,vy,fuel,landed,fault}, `player` {x,y,vx,vy,facing,grounded,carrying}, `camera` {x,y}, `tasks` {batteryDelivered,powerRouted,spareCollected,airFixed}, `power` (lights/air), `air` (game status 0..100), `battery` (game charge 0..100), `checkpoint`, `prompt` {key,label,x,y} or null, `message` (brief line), `messageTime`, `endingTime`, `stars`, `particles` (optional). Objects use stable ids and world coordinates. Character x/y describe feet center. Ship x/y describe bottom center. Camera x/y describe top-left of the 960x540 world viewport. WORLD has width,height,groundY; ground is traversable except explicit platforms/obstacles. PADS have x,y,w. OBJECTS entries battery,socket,airlock,spare,airUnit each have x,y.

`renderer.js` exports `Renderer`; constructor accepts canvas and optional `{assets}`; `render(state,dt)` draws at logical960x540 with device scaling handled internally. It may inspect WORLD/PADS/PLATFORMS/OBJECTS imports. It draws full-screen scenery, camera, lander, lively original pixel astronaut, interactive objects, minimal contextual glyph/key prompts and in-world feedback. It does not mutate mission state or own input/DOM. Root owns HTML/CSS/main.js, audio, asset loading, final integration and release.

Engine may add fields but preserves this contract. Surface progress requires real movement, carrying, proximity, and deliberate interaction; no chapter-skip or debug completion in production. Physics uses capped dt, safe spawns and checkpoint recovery. Top-down obstacles block both axes and can be walked around. Pause/blur stops simulation. Both landing choices reach the same merged mission. Zero fuel has a recoverable outcome. Real tests exercise collision, progression guards, retry, both landing locations, and the complete shared-input route.

## Science guardrails and later chapters

Mars is selected consistently. Dust can obscure sunlight and contaminate equipment; do not portray an Earth-strength hurricane smashing a robust habitat. A damaged greenhouse can fail through dust ingress, seals, or a pre-existing fault. An inverter fault needs evidence; dust is not a radiation event. Seal a pressure leak before replenishing cabin gas. Oxygen generation, CO2 removal, total pressure, water, and heating are distinct. Radiators reject heat to space; cold is not radiation emitted by Earth. A stray terrestrial TV channel is optional clearly fictional humor, not a realistic substitute for Mars radio alignment.

Later chapters (not in this release): outgoing-crew launch preparation and safety delay; storm/greenhouse/drone work; solar cleaning and inverter diagnosis; food/ice/sample exploration; return-to-orbit celebration. The approved leak/air/water/heating chapter is now included in this demo. One speculative technology can be labelled as future engineering. Do not claim historic NASA records prove a fictional habitat failure sequence.

## Acceptance

- Playable controlled landing, then responsive four-way walking/carrying, cabin repair, and Stage 5 sealing/air/heating tasks.
- The main screen is predominantly the world; one relevant resource and one contextual prompt at a time.
- A child can discover the objective from equipment, crew gestures, and short cues.
- Checkpoints recover from mistakes without long replays. Pausing never drains resources.
- Both landing pads and the physical power trade-off work; final crew celebration is reachable.
- Native GML builds; browser has no console errors, missing assets, or stuck interactions.
- Stage and verify a versioned release, preserve the existing release, then switch the authorized hosting pointer. Keep source, tests, manifests, and credentials outside the public root.

## Verification and release state

On 2026-11-14 the top-down engine passed 12 checks, the integrated Ansh model passed 10 checks, and the repository packaging/release suite passed 18 checks. The exact merged browser artifact passed 26 real-input Chromium checks with nine screenshots inspected and no browser/page/request errors. The earlier stale flight-jump defect and depleted-resource checkpoint defect were reproduced before correction. Final browser SHA-256: `9e054816cc8af038ab128f22d70f190a4863a699ece1de5e3428774be95f3505`.

The combined GameMaker native project compiles and its opening/merged assertions pass. Full native input replay after integration and audio/RDP acceptance remain unverified. Browser delivery is the approved separately maintained port, not an official GameMaker export.

The static release and an atomic, health-checked publisher are prepared. This game-development process cannot perform the root-owned live switch because it runs with NoNewPrivileges. Publication remains pending execution by the existing hosting administrator; no DNS/TLS changes or new credentials are requested. The prior live release is preserved until that switch succeeds.
