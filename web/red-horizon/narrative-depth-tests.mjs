import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNarrativeState, recordChapter, chapterStory, decisionStory,
  chooseNarrative, endingCallbacks, crewJournal, CREW_STORIES, CHAPTER_STORIES, DECISION_CATALOG,
} from './narrative.js';

test('a wrong circuit explanation preserves the task and gives a correctable evidence hint', () => {
  const state = createNarrativeState();
  let story = decisionStory('circuit-evidence', state);
  assert.equal(story.id, 'narrative:circuit-evidence');
  assert.deepEqual(story.choices.map(choice => choice.id), ['trace-inverter', 'clean-glass']);
  const wrong = chooseNarrative(state, 'circuit-evidence', 'clean-glass');
  assert.deepEqual([wrong.ok, wrong.correct, wrong.resolved, wrong.firstResolution], [true, false, false, false]);
  assert.match(wrong.feedback, /sunlight.*steady/i);
  assert.match(wrong.feedback, /inverter/i);
  story = decisionStory('circuit-evidence', state);
  assert.equal(story.text, wrong.feedback);
  assert.deepEqual(story.choices.map(choice => choice.id), ['trace-inverter', 'clean-glass']);
  const corrected = chooseNarrative(state, 'circuit-evidence', 'trace-inverter');
  assert.deepEqual([corrected.correct, corrected.resolved, corrected.firstResolution], [true, true, true]);
  assert.equal(state.decisions['circuit-evidence'].attempts, 2);
  assert.equal(state.decisions['circuit-evidence'].mistakes, 1);
  assert.equal(decisionStory('circuit-evidence', state), null);
});

test('the agreed plan is idempotent and repeating a choice cannot add credit or attempts', () => {
  const state = createNarrativeState();
  chooseNarrative(state, 'circuit-evidence', 'trace-inverter');
  const before = JSON.stringify(state);
  for (const id of ['trace-inverter', 'clean-glass']) {
    const result = chooseNarrative(state, 'circuit-evidence', id);
    assert.equal(result.resolved, true);
    assert.equal(result.firstResolution, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test('a rushed return plan cannot grant crew, weather, supply or launch readiness', () => {
  const mission = { resources: { oxygen: 0, water: 0 }, flags: {}, narrative: createNarrativeState() };
  const before = JSON.stringify({resources:mission.resources,flags:mission.flags});
  const wrong = chooseNarrative(mission.narrative, 'return-plan', 'engines-first');
  assert.equal(wrong.resolved, false);
  assert.match(wrong.feedback, /crew|people/i);
  assert.equal(decisionStory('return-plan', mission.narrative).id, 'narrative:return-plan');
  const right = chooseNarrative(mission.narrative, 'return-plan', 'crew-checklist');
  assert.equal(right.firstResolution, true);
  assert.match(right.feedback, /check/i);
  assert.equal(JSON.stringify({resources:mission.resources,flags:mission.flags}), before);
  assert.equal(decisionStory('return-plan', mission.narrative), null);
});

test('the OSD-37 plant comparison corrects a tallest-plant guess without inventing a yield result', () => {
  const state=createNarrativeState();
  assert.equal(DECISION_CATALOG['plant-comparison'].sourceRecordId,'OSD-37');
  assert.deepEqual(decisionStory('plant-comparison',state).choices.map(choice=>choice.id),['matched-controls','bigger-is-better']);
  const wrong=chooseNarrative(state,'plant-comparison','bigger-is-better');
  assert.equal(wrong.resolved,false);
  assert.match(wrong.feedback,/same plant variety and growing conditions/i);
  assert.equal(crewJournal({},state).some(entry=>entry.id==='decision:plant-comparison'),false);
  const right=chooseNarrative(state,'plant-comparison','matched-controls');
  assert.equal(right.firstResolution,true);
  const lesson=crewJournal({},state).find(entry=>entry.id==='decision:plant-comparison');
  assert.deepEqual(lesson.sourceRefs,['OSD-37']);
  assert.equal(lesson.corrected,true);
  assert.match(lesson.text,/do not establish.*harvest/i);
  assert.equal(state.decisions['plant-comparison'].mistakes,1);
  assert.equal(state.decisions['circuit-evidence'],undefined);
});

test('unknown decisions and unlisted answers leave narrative state unchanged', () => {
  const state = createNarrativeState(), before = JSON.stringify(state);
  assert.equal(decisionStory('invented', state), null);
  for (const [id,answer] of [['invented','launch'],['circuit-evidence','replace'],['__proto__','toString']]) {
    assert.equal(chooseNarrative(state,id,answer).ok, false);
    assert.equal(JSON.stringify(state), before);
  }
});

test('JSON restoration keeps wrong-first learning, chapter visits and the final agreed plan', () => {
  const state = createNarrativeState();
  assert.equal(recordChapter(state, 'circuit'), true);
  assert.equal(recordChapter(state, 'circuit'), false);
  assert.equal(recordChapter(state, 'invented'), false);
  chooseNarrative(state, 'circuit-evidence', 'clean-glass');
  const restored = JSON.parse(JSON.stringify(state));
  assert.equal(decisionStory('circuit-evidence', restored).text, decisionStory('circuit-evidence', state).text);
  chooseNarrative(restored, 'circuit-evidence', 'trace-inverter');
  assert.deepEqual(restored.visits, ['circuit']);
  assert.deepEqual(restored.decisions['circuit-evidence'], {attempts:2,mistakes:1,resolved:true,lastChoice:'trace-inverter'});
  assert.equal(state.decisions['circuit-evidence'].resolved, false, 'Restored work does not mutate the checkpoint');
  assert.deepEqual(JSON.parse(JSON.stringify(restored)), restored);
});

test('chapter stories replace briefings with concise one-action handoffs and no purchase menus', () => {
  const mission = {flags:{},resources:{water:0,power:0},narrative:createNarrativeState()};
  const before = JSON.stringify(mission);
  for (const phase of Object.keys(CHAPTER_STORIES)) {
    const story = chapterStory(phase, mission);
    assert.ok(story.speaker && story.text);
    assert.equal(story.choices.length, 1);
    assert.ok(story.text.split(/\s+/).length <= 45, `${phase} briefing is too long`);
    assert.doesNotMatch(JSON.stringify(story), /\u2014|\b\d+\s+(?:power|water|food|parts?|battery)\b/i);
  }
  assert.equal(JSON.stringify(mission), before, 'Reading a story has no simulation effects');
  assert.equal(chapterStory('invented', mission), null);
  const view = chapterStory('greenhouse', mission);
  view.choices[0].id = 'mutated';
  assert.equal(chapterStory('greenhouse', mission).choices[0].id, 'begin');
});

test('dust, simulated particle alert and background radiation stay distinct in chapter handoffs', () => {
  const radiation = chapterStory('radiation', {flags:{}});
  assert.match(radiation.text, /particle/i);
  assert.match(radiation.text, /dust/i);
  assert.match(radiation.trainingLabel,/training/i);
  assert.ok(radiation.sourceRefs.includes('rad-particles') && radiation.sourceRefs.includes('rad-dust'));
  assert.doesNotMatch(radiation.text, /dust (?:caused|made)|zero radiation|dose|mSv|Gy/);
  const ice = chapterStory('ice', {flags:{radiationAlertResolved:true,radiationMissionComplete:true}});
  assert.match(ice.text, /alert.*ended/i);
  const log = crewJournal({flags:{radiationMissionComplete:true}}, createNarrativeState());
  const explanation=log.find(entry=>entry.id==='mission:particle-all-clear');
  assert.match(explanation.text,/background.*radiation.*remain/i);
  assert.match(explanation.text,/simulat|fiction/i);
  assert.match(explanation.text,/cabin air/i);
  assert.match(explanation.text,/hatch.*shut|hatch.*closed/i);
});

test('crew goals have distinct payoffs and the ending only claims completed achievements', () => {
  const state = createNarrativeState();
  chooseNarrative(state,'circuit-evidence','clean-glass');
  chooseNarrative(state,'circuit-evidence','trace-inverter');
  const mission = { flags: {
    returnedToEarth:true, inverterFixed:true, greenhouseDamaged:false, freshMeal:true,
    crewWaterReserved:true, sampleCollected:true, sampleSealed:true,
    radiationCrewGathered:true, radiationVentilationKept:true, radiationMissionComplete:true,
  }};
  const before = JSON.stringify({mission,state});
  const cards = endingCallbacks(mission,state);
  assert.deepEqual(cards.map(card=>card.id), ['leo','nia','mira','ari']);
  assert.match(cards.find(card=>card.id==='leo').text, /welcome lamp/i);
  assert.match(cards.find(card=>card.id==='leo').text, /revised|changed/i);
  assert.match(cards.find(card=>card.id==='nia').text, /meal|harvest/i);
  assert.match(cards.find(card=>card.id==='mira').text, /storm room/i);
  assert.match(cards.find(card=>card.id==='ari').text, /sealed sample/i);
  assert.equal(JSON.stringify({mission,state}), before);
  assert.equal(new Set(Object.values(CREW_STORIES).map(crew=>crew.goal)).size, 4);
  const unearned = endingCallbacks({flags:{returnedToEarth:true}},createNarrativeState());
  assert.doesNotMatch(unearned.find(card=>card.id==='ari').text, /brought.*sample|sample.*home/i);
  assert.doesNotMatch(unearned.find(card=>card.id==='mira').text, /storm room/i);
});

test('partial repairs and emergency meals remain valued without inventing a perfect ending', () => {
  const cards = endingCallbacks({ flags: {
    returnedToEarth:true, inverterBypassed:true, greenhouseDamaged:true,
    sharedEmergencyMeal:true, sampleCollected:true, returnSampleContained:true,
  }},createNarrativeState());
  assert.match(cards.find(card=>card.id==='leo').text, /backup/i);
  assert.match(cards.find(card=>card.id==='nia').text, /shared|share/i);
  assert.match(cards.find(card=>card.id==='ari').text, /containment|contained/i);
  assert.doesNotMatch(cards.map(card=>card.text).join(' '), /perfect|all repairs|clean sample/i);
  const pending = endingCallbacks({flags:{}},createNarrativeState());
  assert.doesNotMatch(pending.map(card=>card.text).join(' '), /we made it|back on Earth|brought.*home/i);
});

test('the ending remembers plant reasoning and a revised departure plan without excluding the player', () => {
  const state=createNarrativeState();
  chooseNarrative(state,'plant-comparison','matched-controls');
  chooseNarrative(state,'return-plan','engines-first');
  chooseNarrative(state,'return-plan','crew-checklist');
  const cards=endingCallbacks({flags:{returnedToEarth:true,freshMeal:true}},state);
  assert.match(cards.find(card=>card.id==='nia').text,/matched.*notes/i);
  assert.match(cards.find(card=>card.id==='mira').text,/changed.*plan/i);
  assert.doesNotMatch(chapterStory('return').text,/four seat/i);
  for (const card of cards) assert.ok(card.text.split(/\s+/).length <=45,card.id+' ending is too long');
});

test('optional crew logs preserve corrected thinking without adding mandatory stories', () => {
  const state = createNarrativeState();
  chooseNarrative(state,'return-plan','engines-first');
  chooseNarrative(state,'return-plan','crew-checklist');
  const before=JSON.stringify(state), entries=crewJournal({flags:{}},state);
  assert.equal(entries.filter(entry=>entry.kind==='crew').length,4);
  const lesson=entries.find(entry=>entry.id==='decision:return-plan');
  assert.ok(lesson);
  assert.equal(lesson.corrected,true);
  assert.match(lesson.text,/check|crew/i);
  assert.equal(JSON.stringify(state),before);
});
