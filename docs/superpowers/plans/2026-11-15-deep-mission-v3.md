# Deep mission v3 implementation plan

> **For agentic workers:** Use subagent-driven development with separate owned files. Root integrates and verifies each deliverable; do not create more agents.

**Goal:** Build the owner-authorized immersive Mars campaign for slot 3, with exciting piloting, meaningful crew decisions, source-backed science and a rewarding Earth return.

**Architecture:** Preserve the tested guided-story baseline at 149d6f9 and its browser evidence. Extend the existing GameMaker/GML project and separate browser port with small deterministic modules, narrative adapters, code-native artwork and reliable dated science snapshots. Root owns shared campaign integration and packaging; twelve agents own distinct work or review domains.

**Tech stack:** GameMaker LTS 2026 / GML Code, vanilla ES modules and Canvas browser port, Python packaging, Node and installed Playwright/Chromium. No new engine or dependency required.

**Spec:** Owner's 15 November instructions and docs/plans/story-landing-v3.md, expanded here under explicit discretion. The owner requests execution without additional permission interviews.

## Global constraints

- Children ages 7 to 12, desktop keyboard/mouse, large readable text, sparse cinematic opening, story thinking rather than control difficulty.
- Exciting, recoverable situations, no lethal countdown, no precision input requirement or long/short E distinction.
- Keep all online versions; the new build targets voiddevs3.brenism.com through existing administrator publication.
- Keep fixed-ish story and visible engineering cause/effect. Choices are about evidence, sequencing and people; avoid purchase menus.
- Keep original artwork/characters. Pokemon, FTL, Mario, Broforce, Oxygen Not Included and Turmoil inform pacing, readable feedback, exploration and connected systems, not copied assets or scripts.
- NASA API, OSDR and DONKI are primary inputs. Add CSA/ISRO/JAXA or papers only where needed. Record URL, identifier, retrieved date, units, raw/curated status, limitations and gameplay interpretation.
- Distinguish absorbed dose, dose equivalent, instrument measurement, particle alert and fictional game status. Never convert DONKI flare class to astronaut dose or claim an invented shielding factor is measured.
- Exact latest ice revision 408bff2: one free scan per attempt, 200 credits, fixed central base, reveal26px, VICTORY / Sufficient water has been obtained. Continue still banks ice for melt/filter.
- All citations used, including design references and media, must be exhaustively compiled to a separate public CITATIONS.md linked from the game menu. No credentials or internal/private links in the public document.
- No em dashes. Preserve member folders and raw copied member models unless integrating a verified handoff.

## Review focus

- A young player misses guidance or chooses an intuitive but unsafe-looking radiation response: explain cause, allow correction, avoid unsupported dose claims.
- Reading, pausing, tab blur, retry and repeated E must not advance hazards, duplicate rewards or bypass shelter/launch requirements.
- Low shared supplies and prior partial tasks must retain a playable whole-campaign route.
- Story and presentation enhancements must remain readable and playable at 1280x720 without crowding the world or hiding cues.
- Every surfaced science number and fact must resolve to an accessible citation with correct units and an honest game interpretation.

## Owned tasks and proof

1. **Opening systems:** engine.js plus opening model/tests. Add meaningful flight/setpiece radio events and recoverable tension to the tested physical route. Preserve physical gates and forgiveness; test pause/retry and no invisible waiting.
2. **World presentation:** renderer.js, crew.js plus presentation helpers. Improve animated atmosphere, character staging, environmental storytelling and scene transitions; render-state determinism and screenshot review.
3. **Narrative depth:** standalone story content/decision module and tests. Give crew distinct voices, evidence-based consequential decisions and ending callbacks. Root integrates into campaign.js; avoid rewriting raw member models. Test wrong-first/recovery and no resource-shop regression.
4. **Native parity:** game/RedHorizon only. Save current132-assertion baseline, then mirror accepted contracts and verify official runtime plus meaningful mission/render checks. Label any unported behavior explicitly.
5. **Playable verification:** browser route/tests only. Preserve40-check baseline, adapt actual inputs to new chapter/decisions, complete all stages and credits, inspect screenshot readability and no errors.
6. **NASA/OSDR discoveries:** science-catalog module/data and research ledger. Retrieve primary API/record content and create concise earned facts plus deeper optional context. Test IDs, units, limitations and source links.
7. **Design comparison/review:** read-only production review plus docs on lessons from official game/design sources. Check proposed decisions against real engineering and child-friendly feedback, report specific fixes.
8. **Radiation evidence:** research-only primary-source ledger, dose/particle/units distinctions and science constraints for the model. Send the model builder a reviewed contract promptly.
9. **Radiation direct-play chapter:** DOM-free model and actor-free renderer with tests. Investigate a particle alert, choose a shielded storm room, gather crew and keep life-support ventilation. Root adds chapter handoffs, parent actor/pause/retry. No numerical health/dose meter.
10. **Audio immersion:** standalone procedural audio module and tests/manual harness, coordinated with UI owner. Muting, pausing and reduced motion respected; no unsupported vacuum sound claims.
11. **Interface/reward:** main.js/index.html/style.css. Clearer portraits, chapter transitions, discoveries/journal and rewarding ending; menu Sources link to public CITATIONS.md. Coordinate audio import and science catalog; no production campaign/model changes.
12. **Citations and reality loop:** deterministic citation compiler and validation tests plus engineering decision ledger. Exhaustively gather all primary sources, media and game design references, preserve distinct IDs/units, reject incomplete new science entries, emit public Markdown and machine audit. Root runs after all integrations.

Each implementation task begins with the smallest meaningful failing behavior check, implements its owned module, runs focused proof and reports inputs/state/output/manual replay. Root reviews before integration, fixes narrow issues and runs a final whole-campaign source and browser/native route. No automatic build or deployment during research.

## Integration order

- [ ] Save browser and native guided-story baseline; record exact evidence without calling it the expanded build.
- [ ] Lock radiation and discovery interfaces from retrieved science and current gameplay seams.
- [ ] Integrate opening, radiation, narrative callbacks, discovery catalog, audio and interface in one complete mission.
- [ ] Iterate decision -> real source/engineering implication -> gameplay feedback -> recovery test -> reviewer findings -> fix. Record this loop per significant decision.
- [ ] Compile public CITATIONS.md; prove every surfaced source is included and its menu link is local/accessible.
- [ ] Update native GML to accepted behavior, run official compile and mission/render proof.
- [ ] Freeze source, build a clean version, run actual browser inputs through Earth, credits and replay with exact artifact hashes.
- [ ] Package browser and YYZ, push Task branch to origin and forgejo, validate slot-3 command, hand accepted artifacts to administrator and verify live only after receipt.

## Owner's final controls and replay direction

The owner subsequently requested automatic continuation at completed exits, Enter as an intuitive alternative, fewer routine tooltips after early levels, optional difficulty settings, and varied underground layouts. These are authorized additions, not another approval checkpoint.

- Walking to a completed room's door advances once after its readiness guards. Locked or unfinished work never advances. E/Enter remain for actual work, evidence and explicit choices; the drilling victory card accepts E/Enter/click.
- The pause menu retains hints and settings. Routine controls fade after handover while objectives, warnings and corrective explanations remain available.
- Normal preserves the tested balance. Hard and Extreme narrow the flight corridor, increase fictional gusts, reduce starting supply margins and complicate seeded drilling geometry. All modes remain recoverable, with stricter skill-based perfection criteria rather than a mandatory retry count.
- Each new mission receives a reproducible stored seed and materially different ice geometry. Retry preserves that mission's map, notes and depleted deposits so learning is useful. Supplying a seed remains a deterministic test interface.
- Store attempt/per-stage results separately from persistent learning notes. An improved retry can earn a better chapter rating without erasing the child's corrected reasoning.
- Final acceptance must cover Enter, automatic doors/readiness, hint settings, mode-specific behavior and new-mission versus retry seed geometry before publication.
