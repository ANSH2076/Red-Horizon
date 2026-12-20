# Hands-on Stage 5 Campaign Integration Plan

**Goal:** Inject Ansh's approved manual life-support chapter into the current R3 browser/native campaign while preserving every other chapter and the complete ending.

**Architecture:** The campaign owns movement, shared resources and checkpoints. The imported challenge owns diagnosis, patch fitting, pressure testing, oxygen batches, thermostat work and persistent discovery state. Existing photo and sound lifecycles host the new content with explicit ownership.

**Tech stack:** GameMaker LTS 2026, GML Code and the separately approved local JavaScript browser port.

**Spec:** Ansh commit `f90642544a4a6d05fcf17bb2f2dfe32de4da7d6f`, `docs/STAGE5_TASK_INTEGRATION.md` and `docs/STAGE5_CHALLENGE_DEMO.md` in the registered Ansh project. The owner's handoff explicitly authorizes implementation and parallel work; no further design gate is pending.

## Boundaries

- Preserve other member folders, difficulty profiles, five existing NASA photo events and Earth recovery, laboratory and credits.
- Use a finite chapter-entry emergency cabinet to reach at least 12 water and 28 battery, retaining higher stocks. Record the additions; Retry never grants another cache.
- Keep actual patch/oxygen/heater actions and held E for MLI. Retire only the old Stage 5 generic completion shortcuts.
- Reading freezes model and movement until explicit Continue. Retry unions earned/read facts, reconstructs unread cards, retains mistakes and skips stale sound events.
- Cache all three archive photos with original source, record ID, retrieval date, credit, units and hash. Sound is original game feedback.
- Publish a new immutable R4 candidate through the existing administrator workflow; retain R3 and earlier versions.

## Parallel implementation and proof

- [x] Browser model: adapt `campaign.js`, `engine.js`, `stage5.js` and imported `stage5-challenge.js`; test safe checkpoints, both station orders, low stock and Retry.
- [x] Browser UI: adapt `main.js`, `index.html`, `style.css`, `campaign-draw.js`, imported draw/audio and shared photo ownership; test metadata-object image mapping and key consumption.
- [x] Native model: import `scr_leak_demo`, adapt campaign/retry, remove generic task bypasses and add focused mission assertions.
- [x] Native presentation: add authored station controls, persistent photo/journal lifecycle, held E and sound gates while retaining the shared actor and existing photo events.
- [x] Packaging: add cached media and provenance, register native resources and bind adapted source; support the imported local named export in the existing bundler.
- [x] Acceptance: 242 merged Node checks, 196 official native assertions, 30 native render fixtures and a 103-check real keyboard/mouse campaign route through homecoming/credits on exact HTML bytes.
- [ ] Release: freeze clean source, produce hash-bound browser ZIP/YYZ and submit the ready R4 administrator request; report actual status to Ansh.

## Review focus

1. Entry stocks below the required manufacturing costs must remain feasible without infinite recharge.
2. Completing an oxygen batch or heat lock must queue its own unread card without overwriting another award.
3. Continuing a card must not also trigger equipment, move the player or resume a manually paused journal.
4. Retry after an unread award or costly mistake must retain knowledge while returning to a safe supply checkpoint.
5. A safe hatch must advance by walking into it, without an extra confirmation, while unfinished manual tasks cannot be bypassed.

Actual checks and publication status are recorded in [the release handoff](../../LEAK_R4_RELEASE.md).
