# Red Horizon full mission

This increment belongs at **https://voiddevs2.brenism.com/**. The main site and earlier releases remain intact. A built artifact or successful local check does not mean publication. See RED_HORIZON_DEPLOY.md for the administrator's exact atomic switch and VERSION_ARCHIVE.md for permanent public access to earlier versions.

## Playable story

1. An off-course lander approaches two bases. Choose the supply depot for parts or the habitat for battery charge. Zero fuel has a safe landing flare.
2. Carry a battery to the airlock, then replace the cabin air-cleaner filter. Route a shared circuit between lights and air; emergency floor strips remain visible.
3. Meet the crew and investigate storm damage. Sudarshan's Stage 4 drone reveals hidden greenhouse gaps. Clues unlock diagnosis and repairs, with visible water, power and part costs. Accepted damage reduces the later harvest.
4. Compare inverter readings and a physical inspection, send evidence to Earth, and wait for its delayed confirmation. Choose a replacement or a backup power route with a later cost.
5. Ansh's Stage 5 separates hull sealing, mixed cabin air, oxygen generation and heat. A Kapton-tape/epoxy fictional hull kit and MLI-inspired wrap use researched material names. Five optional NASA discoveries reward successful work. One shared circuit makes oxygen and heat compete for power.
6. Kelvin's Stage 6 requires dust and output clues before an excursion. The tethered astronaut cleans panels at a visible suit-oxygen cost. Paid retries preserve cleaning and rescue history; poor cleaning increases later power needs.
7. Aaditya's Stage 7 searches hidden ice deposits with three free scans per attempt. One fixed central base supplies the branching pipes, which use an expanded planning-credit budget; extracted ice uses power. Drilled ground reveals its traversed corridor. Retries preserve the map, survey notes, depleted deposits and banked ice, while refreshing the planning budget and three scans. Melt and filter the result, protect drinking water, then produce oxygen for the return ship. A backup solar wing permits empty-power recovery. These empty ship containers are separate from existing cabin supplies.
8. Choose a crop plan and meal, record crew health, align a relay and send a report. Compare actual archived DONKI flare classes. Earth replies after a compressed, explicitly fictional wait.
9. Sudarshan's Stage 8 offers short/long drone surveys with different battery/science outcomes. Seal a Martian sample, then click the slow purple Earth-origin training tracer or use the vacuum with E. The tracer is fictional, not alien life.
10. The actual return model uses inherited base conditions and remaining resources. Check weather and crew, load only missing supplies from a finite cache, commit launch supplies once, and watch the compressed ascent and journey to Earth. The ending awards mission stars and credits Task, Aaditya, Sudarshan, Ansh and Kelvin.

## Controls, inputs and outcomes

Desktop browser, keyboard and mouse. A/D steer the lander and Space fires its engine. WASD/arrows move on foot. One E press picks up, uses, or starts/stops an automatic task. A long press performs the same single action. Escape pauses; R restores safe stops or uses a chapter's own retry. Reading crew choices or NASA facts freezes simulation.

Inside drilling, WASD/arrows move the reticle and E selects. Mouse clicks select tools and routes. Start each pipe network from the fixed middle base; the Base button selects it. R starts another plan without erasing discoveries or extracted ice. Leave is always reachable; after the ice goal, E accepts globally. The parent actor, unrelated captions and header are hidden during the full-screen cutaway. Closed-mode Stage 7 R cannot roll back the extraction ledger.

Member models consume shared resources and flags. Their state changes include discovered clues, repaired equipment, survey progress, remaining supplies and safely retained checkpoints. Visible outputs are world changes, one contextual cue, large story choices, resource indicators, NASA discoveries and a consequence-aware return. All resource points, timings, locations, physics assistance and readiness thresholds are game balance values.

## Member source records

- Sudarshan greenhouse: `f83749198c11f391dd54f53c90e5a42e38a6f925`.
- Sudarshan exploration/return: `8e375e8e6881053ad3f46b791bfc9d68e3f57eae`.
- Ansh repair materials and discoveries: `de1dd99b375c82112f0de2333769531606813df2`.
- Kelvin solar: `91033b1c4c34a033ccc60a954a7f621118677f62`.
- Aaditya ice and free-scan drilling, including numerical repair: `80d240f34a1cb713e1be813b441b5a139051c80c`.

Exact browser copies and SHA256 records are under web/red-horizon/members and docs/design/stage5-integration-source.json. Native models use standard GameMaker events and small GML scripts, with syntax adaptations recorded in their source notes. Other member folders and their pending edits are preserved.

## Science and media

The optional field guide contains 12 sourced cards and five credited NASA images. A dated 8 to 12 May 2024 DONKI FLR snapshot contains 76 returned catalog records; the strongest class in this snapshot is X5.8. The communications exercise compares actual selected records. It is not a current Mars forecast or an astronaut radiation-dose calculation. NASA_DATA.md, science-sources.json and member JSON files record URLs, IDs, dates, units and gameplay interpretations. Gameplay requires no API key or external network requests.

## Manual verification

1. Read the landing briefing and wait; fuel and position must freeze. Land at either base, carry the battery around cargo and repair the filter with one E press. Release E and confirm the automatic repair continues.
2. Scan and repair greenhouse damage, then compare the two inverter clues. An early repair must remain blocked. Pause while Earth reads the evidence and confirm supplies freeze.
3. Seal the hull before adding cabin air. Run the OGA and observe water/battery costs; wrap and heat the cabin on the competing circuit. Open a discovery's deeper NASA source, pause, and retry without losing earned facts.
4. Clean solar panels and return along the tether. In Stage 7, scan free, build a branch, discover rock, retry, and confirm knowledge/banked ice/power persist. Exactly seven ice must support three drinking water and eight oxygen at normal frame rates.
5. Make the meal/report choices, complete the actual sample/tracer task, and attempt an early launch. Weather, crew and supply guards must hold. Recover shortages from the finite cache, launch once and reach Earth before completion/credits appear.

## Verification record

Final artifact hashes, browser route evidence and native logs are recorded in `output/red-horizon-full-v2/release-verification.json` when acceptance is complete. Browser delivery is an explicitly labeled browser port, not an official GameMaker HTML5 export. Native compilation/assertions do not by themselves establish a full manual native keyboard/audio/RDP replay. Child playtesting and the intended 30 to 60 minute average duration remain unmeasured.
