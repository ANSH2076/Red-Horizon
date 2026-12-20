# Crew story and correctable mission decisions

Task's expanded 15 November scope authorizes this story module. It builds on the guided crew story in `149d6f9`. The existing tasks remain the playable engineering models. This revision supplies their dialogue, two additional evidence questions and a source-backed plant comparison. It changes no resource rule or imported member model.

## A personal handover

| Crew member | Personal aim | Object carried through the story | Ending evidence |
| --- | --- | --- | --- |
| Leo, engineer | Finish his welcome lamp before his first visiting crew departs. | A lamp sketch becomes a symbol on the player's mission patch. | The inverter was replaced or the safe backup was used. Corrected reasoning gets an encouraging callback. |
| Nia, botanist | Share a meal from the tray the crew helped protect. | A blue string marks the tray and later the player's patch. | Greenhouse condition and the actual fresh, packed or shared emergency meal determine the line. |
| Mira, commander | Complete the handover with everyone counted and prepared. | Crew seat cards connect the introduction, shelter roll call and departure, including the player. | The storm-room callback requires completed shelter, gathered crew and working ventilation. Earth wording requires actual return. |
| Ari, scientist | Preserve a sample whose history can be trusted. | An unfinished sample label becomes an honest scientific record. | Sealed samples, later containment and incomplete work have different callbacks. |

These people, objects, dialogue and incidents are original fiction. The welcome lamp is a story object, not an added repair or inventory dependency. The blue string does not claim a real plant experiment used that marker.

The handover escalates through dim sunlight, existing equipment faults and a pressure leak. After the solar task, a **separate simulated particle alert** prompts the shelter chapter. Dust is not its cause. The all-clear ends that simulated alert; background space radiation remains. This module imports no radiation measurement or numerical shielding rule.

## Three short thinking decisions

| Event | Trigger owned by root campaign | Choices and feedback | What follows |
| --- | --- | --- | --- |
| `narrative:circuit-evidence` | At the Earth link after both power-trace and inverter clues. | `trace-inverter` is correct. `clean-glass` prompts the child to compare steady sunlight with intermittent inverter output and its fault light. | Correct reasoning immediately opens the existing `circuit:plan` confirmation. Earth delay and the real replacement or low-supply backup still happen. |
| `narrative:plant-comparison` | At Nia's grow tray before the canonical `garden:plant` action. | `matched-controls` is correct. `bigger-is-better` explains why one tall plant cannot establish what spaceflight changed. Match plant variety and growing conditions between flight and ground groups. | Correct reasoning immediately opens the existing plant or low-supply stored-food action. Study data never set crop yield. |
| `narrative:return-plan` | At the first weather or crew station during real preflight. | `crew-checklist` is correct. `engines-first` explains that an engine cannot check people, supplies or weather. | The story closes. E starts the actual station job. Agreeing grants no weather, crew, supply or launch clearance. |

A wrong choice uses one specific causal hint and leaves both choices available. The child can correct it immediately. There is no resource payment, permanent penalty or new countdown. Radiation choices, water reservation, NASA archive reading and sample cleanup remain in their own existing task models.

Chapter stories replace existing briefings rather than creating another briefing layer. The three decision stops are the only additional mandatory story prompts supplied here. Personal history and longer engineering explanations go in the optional crew log. Ending callbacks are four independently displayable cards.

## Integration contract

`web/red-horizon/narrative.js` exports data catalogs `CREW_STORIES`, `CHAPTER_STORIES` and `DECISION_CATALOG`, plus these functions:

- `createNarrativeState()` returns `{version:1, visits:[], decisions:{}}`. Store it at `mission.narrative` and retain it in the normal checkpoint.
- `recordChapter(state, phase)` records a known chapter once and returns whether it was newly recorded. It does not open a story.
- `chapterStory(phase, mission)` returns a detached `{id,speaker,text,choices}` briefing, or null for an unknown phase. Extra `sourceRefs` are metadata. Apply it after the chapter state exists. Damaged greenhouse and completed particle-alert handoffs use the actual mission flags.
- `decisionStory(id, state)` returns `narrative:<id>` in the same story shape, with the latest wrong-answer feedback when needed. It returns null after agreement or for an unknown ID. Root enforces the physical trigger in the table above.
- `chooseNarrative(state, id, choiceId)` returns `{ok,correct,resolved,firstResolution,feedback}`. Unknown IDs/answers leave state unchanged. Only `firstResolution` authorizes the next story transition. Repeating a valid choice after agreement does not add attempts or credit. In that case `correct` describes the already agreed plan.
- `crewJournal(mission, state = mission.narrative)` returns detached entries with `id`, `kind`, `speaker`, `title`, `text`, and optional `sourceRefs`/`corrected`. Four personal crew entries are always available; decision lessons appear after agreement.
- `endingCallbacks(mission, state = mission.narrative)` returns four detached `{id,speaker,title,text}` cards, with IDs `leo`, `nia`, `mira`, `ari`. Before Earth return it returns pending goals, so reading the helper cannot invent a completed mission.

Each stored decision is `{attempts,mistakes,resolved,lastChoice}`. It contains no closures, objects from member models, resources, timer or reward counter. Ordinary JSON save/restore preserves correction history. Reading briefs, logs and callbacks does not mutate state.

Root keeps pause, story freeze, chapter guards, checkpoint timing and reward ownership. `firstResolution` prevents repeat rewards but does not replace physical task readiness. New narrative functions do not call another module, move actors or advance time.

## Science provenance and interpretation

| Source | Existing record and retrieval | Units and use |
| --- | --- | --- |
| [NASA Martian dust storms](https://www.nasa.gov/solar-system/the-fact-and-fiction-of-martian-dust-storms/) | `NASA The Fact and Fiction of Martian Dust Storms, 2015-09-18`, retrieved 2026-11-14; `web/red-horizon/science-sources.json`. | Qualitative dust and sunlight context. The steady input, faulty inverter and crew response are invented evidence for the fictional engineering decision. |
| [NASA OSDR OSD-37 metadata](https://osdr.nasa.gov/osdr/data/osd/meta/37), [study record](https://osdr.nasa.gov/bio/repo/data/studies/OSD-37/) | `OSD-37`, DOI `10.26030/zmwr-qf48`, retrieved 2026-11-15T05:04:05Z; `web/red-horizon/data/osdr-study.json`, verified by the science agent. | Qualitative matched flight/ground comparison. Child-facing wording uses plant variety for ecotype. No height, crop yield or numerical result is imported into this story module. |
| [NASA Mars facts](https://science.nasa.gov/mars/facts/) | `NASA Science / Mars / Facts / Atmosphere`, retrieved 2026-11-14; member Stage 9 `return.json`. | Qualitative environmental context. Weather waiting and departure checklist are fictional game safety steps. |
| [NASA/JPL biological cleanliness](https://www.jpl.nasa.gov/news/press_kits/mars_2020/landing/mission/spacecraft/biological_cleanliness/) | `NASA/JPL Mars 2020 Landing Press Kit / Spacecraft / Biological Cleanliness`, retrieved 2026-11-14; member Stage 8/9 source records. | Qualitative containment context. Fictional tracer cleanup and late containment do not establish real sample-return safety or prove a sample is scientifically clean. |
| [Radiation evidence ledger](../research/radiation-design-v3.md) | `rad-particles`, `rad-shelter`, `rad-ventilation`, `rad-dust` in `web/red-horizon/data/radiation-science.json`, retrieved 2026-11-15. Narrative wording reviewed by that agent. | Qualitative particle alert, shelter, ventilation and dust distinctions. Full URLs, record identifiers and retrieval metadata remain in that source bundle. Ventilation circulates internal cabin air with the outer hatch shut. No dose or shielding number is introduced here. |

## Verification and manual replay

`node --test web/red-horizon/narrative-depth-tests.mjs` checks wrong-first recovery, one-time agreement, invalid answers, JSON restoration, detached read operations, short chapter briefings, source-backed plant wording, particle/dust distinctions, condition-based endings and optional corrected-thinking logs. Whole-campaign, rendered browser and native parity checks belong to their respective integration owners.

Manual replay after root integration: collect both circuit clues and choose cleaning first; inspect the hint, revise to the inverter and confirm with Earth. At the grow tray, choose the tallest plant, revise to matched groups and do the real tray job. At preflight, choose engine-first, revise to the checklist and finish the actual stations. Reach Earth, cycle the crew callbacks and open the optional log. Repeat a partial-repair or depleted-supply route and confirm the ending acknowledges the actual backup and meal instead of claiming a perfect repair.
