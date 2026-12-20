import test from 'node:test';
import assert from 'node:assert/strict';

const api = await import('./difficulty.js').catch(() => null);

test('difficulty selection defaults safely and preserves Normal mission supplies and flight', () => {
  assert.ok(api?.difficultyRules, 'Difficulty rules must be available to new missions');
  const normal = api.difficultyRules();
  assert.equal(normal.id, 'normal');
  for (const id of ['unknown', '__proto__', null, 42]) assert.equal(api.difficultyRules(id).id, 'normal');
  assert.deepEqual(normal.entrySupplies, {power:70,oxygen:90,water:68,food:64,fuel:65,crewHealth:94,scienceScore:0,battery:90,spareParts:8});
  assert.deepEqual(normal.flight, {gateRadiusMultiplier:1,gustMultiplier:1,recoveryDelay:8,gateRecoveryDelay:21});
  assert.deepEqual(Object.keys(api.DIFFICULTIES), ['normal', 'hard', 'extreme']);
  assert.throws(() => { normal.flight.gateRadiusMultiplier = 0; }, TypeError);
  assert.equal(api.difficultyRules().flight.gateRadiusMultiplier, 1);
});

test('higher difficulties increase physical and planning challenge without removing recovery', () => {
  assert.ok(api?.difficultyRules);
  const rules = ['normal','hard','extreme'].map(api.difficultyRules);
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    assert.ok(r.flight.gateRadiusMultiplier >= .6 && r.flight.gateRadiusMultiplier <= 1);
    assert.ok(r.flight.gustMultiplier >= 1 && r.flight.gustMultiplier <= 2.5);
    assert.ok(r.flight.recoveryDelay > 0 && r.flight.gateRecoveryDelay <= 32);
    assert.ok(r.entrySupplies.water >= 40 + 13 + 6 + 2, 'Full repairs, oxygen and dinner must remain affordable');
    assert.ok(r.entrySupplies.spareParts >= 6 + 1, 'Full greenhouse repair must leave one inverter spare');
    assert.ok(Object.values(r.entrySupplies).every(Number.isFinite));
    assert.equal(r.ice.pocketCount, 6);
    assert.match(r.balanceNotice, /fictional|invented/i);
    if (i) {
      assert.ok(r.flight.gateRadiusMultiplier < rules[i-1].flight.gateRadiusMultiplier);
      assert.ok(r.flight.gustMultiplier > rules[i-1].flight.gustMultiplier);
      assert.ok(r.ice.rockCount > rules[i-1].ice.rockCount);
      assert.ok(r.ice.pocketScale < rules[i-1].ice.pocketScale);
      assert.ok(r.entrySupplies.power < rules[i-1].entrySupplies.power);
    }
  }
});

test('explicit mission seeds wrap to uint32 and cannot silently read wall time', () => {
  assert.ok(api?.createMissionSeed && api?.chapterSeed);
  for (const [input, expected] of [[0,0],[7,7],[-1,4294967295],[4294967296,0],[17.9,17]]) {
    assert.equal(api.createMissionSeed(input), expected);
    assert.equal(api.createMissionSeed(input), expected);
  }
  for (const input of [NaN, Infinity, '7', null]) assert.throws(() => api.createMissionSeed(input), TypeError);
  for (const input of [undefined, NaN, Infinity, '7']) assert.throws(() => api.chapterSeed(input,'ice'), TypeError);
  assert.throws(() => api.chapterSeed(7,''), TypeError);
});

test('new mission seeds differ while chapter generation remains repeatable and isolated', () => {
  assert.ok(api?.createMissionSeed && api?.chapterSeed);
  const first = api.createMissionSeed(), second = api.createMissionSeed();
  assert.ok(Number.isInteger(first) && first >= 0 && first <= 4294967295);
  assert.notEqual(second, first);
  const ice = api.chapterSeed(7,'ice');
  api.chapterSeed(900,'descent');
  assert.equal(api.chapterSeed(7,'ice'), ice);
  assert.notEqual(api.chapterSeed(8,'ice'), ice);
  assert.notEqual(api.chapterSeed(7,'solar'), ice);
  assert.equal(api.chapterSeed(JSON.parse(JSON.stringify({seed:7})).seed,'ice'), ice);
});

test('repeated automatic entropy still creates distinct new missions', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'crypto');
  try {
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues(buffer){buffer[0]=123;return buffer;}}});
    const seeds = Array.from({length:20},()=>api.createMissionSeed());
    assert.equal(new Set(seeds).size,20,'Repeated creation must not alternate two seeds');
  } finally {
    if(previous)Object.defineProperty(globalThis,'crypto',previous);else delete globalThis.crypto;
  }
});

test('chapter seed fixtures match the integer LCG contract used by the native port', () => {
  for (const [seed,chapter,expected] of [[0,'ice',3771282882],[7,'ice',2067782935],
    [7,'descent',1695288006],[7,'solar',804494283],[4294967295,'ice',2510221151]]) {
    assert.equal(api.chapterSeed(seed,chapter),expected);
  }
});

function gameState(difficulty='normal') {
  return {mission:{settings:{difficulty},resources:{},flags:{},narrative:{decisions:{}},stageStats:{},stageResults:{},stageAttempts:{}},chapter:{}};
}

test('safe assisted flight can finish while stricter landing perfection rewards usable fuel and control', () => {
  assert.ok(api?.gradeStage);
  const s=gameState('extreme');
  s.flight={completed:false,assisted:false,gatesPassed:0};s.ship={fuel:70};
  assert.equal(api.gradeStage('descent',s),1);
  Object.assign(s.flight,{completed:true,gatesPassed:5,assisted:true});
  assert.equal(api.gradeStage('descent',s),2);
  s.flight.assisted=false;
  assert.equal(api.gradeStage('descent',s),3);
  s.ship.fuel=44;
  assert.equal(api.gradeStage('descent',s),2);
  s.mission.settings.difficulty='normal';
  assert.equal(api.gradeStage('descent',s),3);
  assert.equal(api.gradeStage('invented',s),1);
});

test('solar and greenhouse perfection require actual finished physical work at each tier', () => {
  assert.ok(api?.gradeStage);
  const s=gameState();
  s.chapter={complete:true,solarEfficiency:60,view:{outcome:'partial'}};
  assert.equal(api.gradeStage('solar',s),3);
  s.mission.settings.difficulty='hard';
  assert.equal(api.gradeStage('solar',s),2);
  s.chapter.solarEfficiency=80;
  assert.equal(api.gradeStage('solar',s),3);
  s.mission.settings.difficulty='extreme';
  assert.equal(api.gradeStage('solar',s),2);
  s.chapter.solarEfficiency=100;
  assert.equal(api.gradeStage('solar',s),3);
  s.chapter.view.outcome='rescue';
  assert.equal(api.gradeStage('solar',s),2);
  s.chapter={complete:true};s.mission.flags.greenhouseDamaged=true;
  assert.equal(api.gradeStage('greenhouse',s),2);
  s.mission.flags.greenhouseDamaged=false;
  assert.equal(api.gradeStage('greenhouse',s),3);
});

test('a corrected retry can earn perfection without erasing learning or requiring any retry count', () => {
  assert.ok(api?.gradeStage);
  const s=gameState('extreme');
  s.chapter.fixed=true;s.mission.flags.inverterFixed=true;
  s.mission.narrative.decisions['circuit-evidence']={resolved:true,mistakes:2};
  assert.equal(api.gradeStage('circuit',s),2);
  s.mission.stageStats.circuit={decisionMistakesAtStart:2,mistakes:0};
  const before=JSON.stringify(s);
  assert.equal(api.gradeStage('circuit',s),3);
  assert.equal(JSON.stringify(s),before,'Grading must not rewrite a saved attempt or learning log');
  for(const attempts of [0,1,2,1000]){
    s.mission.stageAttempts.circuit=attempts;
    assert.equal(api.gradeStage('circuit',s),3,'Attempts are history, not a perfection requirement');
  }
  s.mission.stageStats.circuit.mistakes=1;
  assert.equal(api.gradeStage('circuit',s),2);
  s.mission.settings.difficulty='hard';
  assert.equal(api.gradeStage('circuit',s),3);
  s.mission.narrative.decisions['circuit-evidence'].resolved=false;
  assert.equal(api.gradeStage('circuit',s),2);
});

test('ice and radiation stars require the protected reserve and complete crew precautions', () => {
  assert.ok(api?.gradeStage);
  const s=gameState('extreme');
  s.chapter={complete:true,crewReserve:0,resources:{oxygen:8}};
  Object.assign(s.mission.flags,{shipSupplied:true,shipOxygenReady:true,crewWaterReserved:true});
  assert.equal(api.gradeStage('ice',s),2);
  s.chapter.crewReserve=3;
  assert.equal(api.gradeStage('ice',s),3);
  Object.assign(s.mission.flags,{radiationMissionComplete:true,radiationCrewGathered:true,radiationAlertResolved:true});
  assert.equal(api.gradeStage('radiation',s),2);
  s.mission.flags.radiationVentilationKept=true;
  assert.equal(api.gradeStage('radiation',s),3);
});

test('higher-tier crew care and exploration stars require fresh food, the longer survey and completed checks', () => {
  const s=gameState('extreme');
  s.chapter={planted:true,fed:true,health:true};
  Object.assign(s.mission.flags,{cropExpanded:true,packedMeal:true});
  s.mission.narrative.decisions['plant-comparison']={resolved:true,mistakes:0};
  assert.equal(api.gradeStage('garden',s),2);
  s.mission.flags.freshMeal=true;
  assert.equal(api.gradeStage('garden',s),3);
  s.chapter={complete:true};
  Object.assign(s.mission.flags,{sampleCollected:true,sampleSealed:true,contaminationCleaned:true});
  assert.equal(api.gradeStage('explore',s),2);
  s.mission.flags.exploreLongRoute=true;
  assert.equal(api.gradeStage('explore',s),3);
  Object.assign(s.mission.flags,{returnedToEarth:true,returnWeatherCleared:true,returnCrewReady:true,returnSuppliesReady:true,returnLaunched:true});
  s.mission.narrative.decisions['return-plan']={resolved:true,mistakes:0};
  assert.equal(api.gradeStage('return',s),3);
  s.mission.flags.returnCrewReady=false;
  assert.equal(api.gradeStage('return',s),2,'An engine and arrival flag cannot stand in for a completed crew check');
});

test('simple opening and air-system grades still distinguish unfinished and fully restored jobs', () => {
  const s=gameState('hard');
  assert.equal(api.gradeStage('surface',s),1);
  s.tasks={batteryDelivered:true,airFixed:false};
  assert.equal(api.gradeStage('surface',s),3);
  assert.equal(api.gradeStage('interior',s),1);
  s.tasks.airFixed=true;s.air=100;
  assert.equal(api.gradeStage('interior',s),3);
  assert.equal(api.gradeStage('handover',s),3);
  s.mission.flags.habitatSafe=true;
  s.leak={phase:'complete',allStable:true,oxygenRestored:true,heatRestored:false};
  assert.equal(api.gradeStage('leak',s),2);
  s.leak.heatRestored=true;
  assert.equal(api.gradeStage('leak',s),3);
  s.chapter.replyReady=true;s.mission.flags.donkiArchiveRead=false;
  assert.equal(api.gradeStage('comms',s),2);
  s.mission.flags.donkiArchiveRead=true;
  assert.equal(api.gradeStage('comms',s),3);
});

test('Normal mission stars preserve legacy results while tougher perfect missions need every recorded stage', () => {
  assert.ok(api?.missionStars);
  const s=gameState();
  for(const [flags,stars] of [[{},2],[{greenhouseDamaged:true},1],
    [{sampleSealed:true,contaminationCleaned:true},3],
    [{sampleSealed:true,contaminationCleaned:true,powerShortage:true},2]]){
    s.mission.flags=flags;assert.equal(api.missionStars(s),stars);
  }
  s.mission.settings.difficulty='extreme';
  s.mission.flags={returnedToEarth:true,sampleSealed:true,contaminationCleaned:true};
  assert.equal(api.missionStars(s),1,'Empty results cannot become an extreme perfect mission');
  for(const phase of ['descent','greenhouse','circuit','leak','solar','radiation','ice','garden','comms','explore','return']){
    s.mission.stageResults[phase]={stars:3,difficulty:'extreme',attempts:1};
  }
  assert.equal(api.missionStars(s),3);
  s.mission.stageResults.solar.stars=2;
  assert.equal(api.missionStars(s),2);
  s.mission.stageResults.solar.stars=1;
  assert.equal(api.missionStars(s),1);
  s.mission.stageResults.solar={stars:3,difficulty:'normal'};
  assert.equal(api.missionStars(s),1,'A result from another setting cannot satisfy extreme perfection');
});
