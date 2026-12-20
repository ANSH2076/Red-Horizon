# Guided landing and crew-led story revision

Task's 15 November request authorizes this revision: longer, more enjoyable and slightly harder landing with a loose specific path; introduce one named character immediately at landing while showing the rest; prefer a fixed story over spending resources for chores. Judging gives equal 10-point weights to impact, creativity, validity, relevance and presentation, and prioritizes a clear blueprint. This follows the owner's earlier instruction to implement reasonable choices without another approval interview.

## Chosen scope

Build on the current GameMaker/GML project and matching browser port. Preserve the published slot-2 game. This next substantial increment is staged separately for voiddevs3; publication still uses the administrator. No account or model settings change.

The shortest coherent approach is a guided-flight sequence and narrative adapters around the existing task models. A fully scripted flight would remove the requested piloting challenge; keeping the open sandbox would not add a path. Use a loose beacon corridor with forgiving steering and reserve assistance. Normal landing targets roughly 45 to 60 seconds, rather than a passive countdown. Gate progress requires actual positioning, has clear recovery when missed, and cannot strand an empty-fuel player. Two destinations can remain, but following the path is now the primary goal rather than optimizing pad resource rewards. Mid-flight crew callouts are short, nonmodal and do not take control away.

Flight contract: exported APPROACH_GATES and FLIGHT_CONFIG in engine.js; state.flight has gateIndex, gatesPassed, elapsed, assisted and completed. One active beacon is prominent, with the path ahead subdued. Record threshold/recovery assists honestly as invented game rules, not a real Mars flight solution. Pause/reading/invalid time must still freeze the sequence.

Crew contract: crew.js exports CREW_ROSTER with names, roles, colors and surface positions. Leo is the local engineer who greets the player at touchdown. Mira is commander, Nia botanist and Ari scientist. Others are already visibly working near the habitat. Label actors with their names. Leo's welcome explains the next story action; avoid a roster lecture or four simultaneous popups. Keep existing E/WASD controls and cargo collisions.

Campaign: retain the existing hands-on science tasks and their causal order, but replace shopping-style resource menus with one next crew action. Greenhouse repair follows discovered clues in order; inverter replacement follows evidence; dinner and reports are shared crew jobs. Resource effects remain internal/visible context and existing shortages retain a safe continuation, not a new resource-allocation challenge. Keep the water/oxygen reserve lesson, shared oxygen/heater circuit, free-scan drilling rules and source-backed NASA discoveries. Do not erase scientific cause/effect or rewrite frozen member source modules to hide accounting. Narrative changes belong in root campaign/adapters. Existing archived member/model tests remain meaningful for those unchanged rules.

## Acceptance and implementation

1. Add failing guided-flight model checks, then implement actual beacon progression and forgiving recovery. Prove normal duration, both landing routes if retained, empty fuel, wrong-way recovery, pause/retry and no premature touchdown.
2. Render the active beacon corridor and flight feedback, plus named crew visible on touchdown and Leo's welcome. Inspect screenshots at 1280x720 for readable, sparse cues and collisions.
3. Make canonical story actions replace cost/prioritization menus. Preserve chapter guards and resource consequences, safe partial outcomes, NASA quiz and complete Earth/credits route. Add scenario checks that no story step becomes stuck at low supplies.
4. Mirror supported changes in native GML with standard events and small functions, then compile/run meaningful assertions.
5. Run the complete browser keyboard/mouse route on the final artifact, including actual guided flight, named touchdown crew, one-press tasks and all stages to Earth. Preserve the existing 36-check version's evidence in its own output folder.
6. Build to output/red-horizon-story-v3/site, record exact source/member provenance, stage the immutable slot-3 release and a concise 90-second judge guide. Preserve both existing public game URLs and all archives. Do not claim live until administrator publication and public verification.
