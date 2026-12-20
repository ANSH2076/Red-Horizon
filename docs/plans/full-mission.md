# Full mission integration

Owner authorization: Task requests a complete playable mission, member-stage integration, fewer larger prompts, slower story-led play, consistent E controls, credits for all five members, and preserved online versions. This is execution of that direction, not a new questionnaire.

## Experience

Keep the existing original canvas graphics and keyboard movement. Every machine uses one press of E to start or stop a visible automatic task. Moving away may stop a physical task, but pressing longer must never trigger an extra action. One edge-triggered press per task. Reading and choices pause resource use. Crew dialogue waits for the player. One instruction card is shown at a time with large text. No em dashes in new player-facing copy.

Story: a relief crew arrives to help residents return home. The storm interrupts handover, damages the greenhouse, and leaves failing air and power systems. The player investigates clues, chooses how to use limited supplies, restores a safe habitat, gathers water and oxygen, supports food and science, and prepares a delayed but safe crew launch. Choices change later resources and the closing crew report. Mistakes recover through local retries and reserve supplies. No lethal countdown or false radiation-dose claim.

Playable order: landing and powered airlock; handover and cabin repair; Stage 4 greenhouse drone; Stage 4.1 inverter clues and delayed Earth confirmation; Stage 5 leak, pressure, oxygen and heating; Stage 6 solar inspection, tether and cleaning; ice extraction, purification and oxygen with drinking reserve; food/health maintenance; communication alignment and delayed report; drone sample collection and contamination cleanup; weather clearance, launch and credits. Greenhouse and solar rules come from the members' stable sources, not substitute reimplementations. Preserve any unavailable subpart as explicitly unimplemented until it exists; do not claim it is integrated.

Corner label uses Stage N plus a short suggestive title, for example Stage 5 / Oxygen!!!. Color is an extra difficulty hint and is never the only indicator. Detailed facts stay optional. Main instructions remain readable at 1280x720. Credits name Task, Aaditya, Sudarshan, Ansh and Kelvin, with actual contributions and source attribution.

Descent starts off the pad route, between distinct landing areas. Both landing destinations remain usable. Landing choice affects the crew welcome and starting supplies, so feedback acknowledges the chosen route. Main site has now been published by its administrator; preserve it while building slot 2.

## Ownership and state

Task owns shared Game movement, progression, story decisions and final release. Member folders stay untouched. Import reviewed commits or exact files with provenance under web/red-horizon/members. A small adapter consumes each member's tested model and exposes plain chapter data. Campaign resources persist between chapters. Chapter-specific retry uses the member's own retry rules, preserving resource costs and earlier consequences. Parent checkpoints cover the opening and chapter boundaries. HUD resources are fictional game status, not real concentrations or measured quantities.

Story interface: state.story = {speaker,text,choices:[{id,label,detail?}]}; Game.chooseStory(id) consumes a choice once. Game.update freezes simulation while story exists. The UI owns accessible buttons and clears held keys after a choice. Game.update owns chapter simulation; main.js must not independently update Stage 5.

Chapter adapter interface: createGreenhouse(resources,flags), updateGreenhouse(chapter,dt,input), actGreenhouse(chapter,action), retryGreenhouse(chapter), drawGreenhouse(ctx,chapter,time); same pattern for Solar. Exported chapter includes view, resources, flags, complete, prompt, message. Aaditya ice API remains createIceState/updateIce/interactIce/drawIce. Root owns astronaut rendering for ice and generic rooms; drone/solar adapters own their specific playable actor. Renderer accepts chapterDraw(ctx,state,time) and uses it for all campaign phases. Root draws prompts once.

## Implementation and proof

1. Coordinate ready member commits and record exact source paths/hashes. Preserve uncommitted member work.
2. Adapt stable Stage 4 and 6 models and data, with resource handoffs, retry and rendering. Pin clue gating and consequences in tests.
3. Implement campaign progression, story choices and recovery. Fix E semantics in the responsible shared adapter and opening repair. Test held-key transitions, pause, retries and a complete good/bad route.
4. Enlarge and simplify UI, add crew cards, difficulty stage labels, consistent iconography and credits. Test real keyboard plus button flow, readable sizes and no overlapping prompts.
5. Integrate Aaditya source when ready. Update native GameMaker campaign to match supported behavior and honestly record verification limits.
6. Build a separate versioned browser artifact. Run member tests, campaign tests, release validation, native compile and real browser playthrough. Inspect screenshots and console/network errors.
7. Publish this increment only to voiddevs2 via existing hosting administrator. Preserve the main site and previous releases. Larger future increments use voiddevs3 onward; version archive URLs must remain reachable. Verify HTTPS bytes and gameplay before calling it live.
