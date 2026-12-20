// Fictional game balance, not agency measurements or validated human difficulty.
const balanceNotice = 'All difficulty settings are invented game balance values, not NASA measurements. Difficulty has not been validated with human playtests.';
const profiles = {
  normal: {
    label:'Normal', summary:'Wide beacons, steady supplies and roomy drilling routes.',
    flight:{gateRadiusMultiplier:1,gustMultiplier:1,recoveryDelay:8,gateRecoveryDelay:21},
    entrySupplies:{power:70,oxygen:90,water:68,food:64,fuel:65,crewHealth:94,scienceScore:0,battery:90,spareParts:8},
    ice:{pocketCount:6,rockCount:3,pocketScale:1,depthBias:0},
    perfection:{requireUnassistedLanding:false,minimumLandingFuel:0,maxDecisionMistakes:null,minimumSolarEfficiency:0,requireFreshMeal:false,requireInverterReplacement:false,requireLongSurvey:false}
  },
  hard: {
    label:'Hard', summary:'Narrower beacons, stronger winds, fewer supplies and tighter drilling routes.',
    flight:{gateRadiusMultiplier:.8,gustMultiplier:1.6,recoveryDelay:11,gateRecoveryDelay:25},
    entrySupplies:{power:56,oxygen:86,water:66,food:56,fuel:60,crewHealth:94,scienceScore:0,battery:82,spareParts:7},
    ice:{pocketCount:6,rockCount:5,pocketScale:.84,depthBias:25},
    perfection:{requireUnassistedLanding:true,minimumLandingFuel:30,maxDecisionMistakes:1,minimumSolarEfficiency:80,requireFreshMeal:false,requireInverterReplacement:true,requireLongSurvey:true}
  },
  extreme: {
    label:'Extreme', summary:'Tight beacons, strong winds, lean supplies and demanding drilling routes. Rescue remains available.',
    flight:{gateRadiusMultiplier:.62,gustMultiplier:2.4,recoveryDelay:15,gateRecoveryDelay:32},
    entrySupplies:{power:42,oxygen:78,water:64,food:48,fuel:55,crewHealth:94,scienceScore:0,battery:72,spareParts:7},
    ice:{pocketCount:6,rockCount:7,pocketScale:.7,depthBias:45},
    perfection:{requireUnassistedLanding:true,minimumLandingFuel:45,maxDecisionMistakes:0,minimumSolarEfficiency:100,requireFreshMeal:true,requireInverterReplacement:true,requireLongSurvey:true}
  }
};
for (const [id, profile] of Object.entries(profiles)) {
  Object.assign(profile,{id,balanceNotice});
  for (const value of Object.values(profile)) if (value && typeof value === 'object') Object.freeze(value);
  Object.freeze(profile);
}
export const DIFFICULTIES = Object.freeze(profiles);
export function difficultyRules(id = 'normal') {
  return Object.hasOwn(DIFFICULTIES,id) ? DIFFICULTIES[id] : DIFFICULTIES.normal;
}

function uint32(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('A mission seed must be a finite number.');
  return Math.trunc(value) >>> 0;
}
// Same integer LCG as the original ice model. GML: (n * 1664525 +
// 1013904223) mod 4294967296. Its unsigned product stays below 2^53.
const lcg = n => (Math.imul(n,1664525) + 1013904223) >>> 0;
let lastGenerated, lastEntropy;
export function createMissionSeed(entropy) {
  if (entropy !== undefined) return uint32(entropy);
  const raw = globalThis.crypto?.getRandomValues
    ? globalThis.crypto.getRandomValues(new Uint32Array(1))[0] : Date.now() >>> 0;
  let seed = raw === lastEntropy ? lcg(lastGenerated) : raw;
  if (seed === lastGenerated) seed = lcg(seed);
  lastEntropy = raw;
  lastGenerated = seed;
  return seed;
}
export function chapterSeed(seed, chapter) {
  let n = uint32(seed);
  if (typeof chapter !== 'string' || !chapter.length) throw new TypeError('A chapter seed needs a chapter name.');
  // GML can mirror this with ord(string_char_at(chapter,i)), XOR, then LCG.
  for (const character of chapter) n = lcg(n ^ character.codePointAt(0));
  return n;
}

const decisionFor = {circuit:'circuit-evidence',garden:'plant-comparison',return:'return-plan'};
const gradedStages = ['descent','greenhouse','circuit','leak','solar','radiation','ice','garden','comms','explore','return'];
function cleanAttempt(phase, mission, rules) {
  const limit = rules.perfection.maxDecisionMistakes;
  if (limit === null) return true;
  const decision = mission.narrative?.decisions?.[decisionFor[phase]];
  if (decisionFor[phase] && !decision?.resolved) return false;
  const stats = mission.stageStats?.[phase] || {};
  const mistakes = Math.max(0,(decision?.mistakes || 0) - (stats.decisionMistakesAtStart || 0)) + (stats.mistakes || 0);
  return Number.isFinite(mistakes) && mistakes <= limit;
}

// Call before replacing the outgoing chapter. The host records the result;
// this function never changes resources, rewards, attempt counts or knowledge.
// Retry sets stageStats[phase] to {mistakes:0, decisionMistakesAtStart:<current
// relevant narrative mistakes>}. Attempt counts never determine perfection.
export function gradeStage(phase, state = {}) {
  const mission = state.mission || {}, flags = mission.flags || {}, chapter = state.chapter || {};
  const rules = difficultyRules(mission.settings?.difficulty), p = rules.perfection;
  let complete = false, perfect = false;
  switch (phase) {
    case 'descent':
      complete = Boolean(state.flight?.completed);
      perfect = state.flight?.gatesPassed >= 5 && (!p.requireUnassistedLanding || !state.flight.assisted)
        && state.ship?.fuel >= p.minimumLandingFuel;
      break;
    case 'surface': complete = perfect = Boolean(state.tasks?.batteryDelivered); break;
    case 'interior': case 'handover': complete = perfect = Boolean(state.tasks?.airFixed && state.air >= 99.9); break;
    case 'greenhouse':
      complete = Boolean(chapter.complete || flags.stage04Accepted);
      perfect = flags.greenhouseDamaged === false;
      break;
    case 'circuit':
      complete = Boolean(chapter.fixed || flags.inverterFixed || flags.inverterBypassed);
      perfect = p.requireInverterReplacement ? Boolean(flags.inverterFixed) : complete;
      break;
    case 'leak':
      complete = Boolean(flags.habitatSafe || state.leak?.phase === 'complete');
      perfect = Boolean(state.leak?.allStable && state.leak.oxygenRestored && state.leak.heatRestored);
      break;
    case 'solar':
      complete = Boolean(chapter.complete || flags.stage06Complete);
      perfect = (chapter.solarEfficiency ?? flags.solarEfficiency ?? 0) >= Math.max(60,p.minimumSolarEfficiency)
        && chapter.view?.outcome !== 'rescue';
      break;
    case 'radiation':
      complete = Boolean(flags.radiationMissionComplete);
      perfect = Boolean(flags.radiationCrewGathered && flags.radiationVentilationKept && flags.radiationAlertResolved);
      break;
    case 'ice':
      complete = Boolean(chapter.complete || flags.shipSupplied);
      perfect = Boolean(flags.crewWaterReserved && flags.shipOxygenReady && chapter.crewReserve >= 3-1e-8
        && chapter.resources?.oxygen >= 8-1e-8);
      break;
    case 'garden':
      complete = Boolean(chapter.planted && chapter.fed && chapter.health);
      perfect = Boolean(flags.cropExpanded && (p.requireFreshMeal ? flags.freshMeal : flags.freshMeal || flags.packedMeal));
      break;
    case 'comms':
      complete = Boolean(chapter.replyReady || flags.reportReceived);
      perfect = Boolean(flags.donkiArchiveRead);
      break;
    case 'explore':
      complete = Boolean(chapter.complete || flags.explorationComplete);
      perfect = Boolean(flags.sampleCollected && flags.sampleSealed && flags.contaminationCleaned
        && (!p.requireLongSurvey || flags.exploreLongRoute));
      break;
    case 'return':
      complete = Boolean(flags.returnedToEarth || chapter.complete);
      perfect = Boolean(flags.returnWeatherCleared && flags.returnCrewReady && flags.returnSuppliesReady && flags.returnLaunched
        && (!flags.sampleCollected || flags.sampleSealed || flags.returnSampleContained));
      break;
  }
  return complete ? perfect && cleanAttempt(phase,mission,rules) ? 3 : 2 : 1;
}

export function missionStars(state = {}) {
  const mission = state.mission || {}, flags = mission.flags || {}, rules = difficultyRules(mission.settings?.difficulty);
  const legacy = 1 + Number(Boolean(flags.sampleSealed && flags.contaminationCleaned))
    + Number(!flags.greenhouseDamaged && !flags.powerShortage);
  if (rules.id === 'normal') return legacy;
  if (!flags.returnedToEarth) return 1;
  const results = gradedStages.map(phase => mission.stageResults?.[phase]);
  if (results.some(result => !result || result.difficulty !== rules.id || result.stars < 2 || !Number.isFinite(result.stars))) return 1;
  return legacy === 3 && results.every(result => result.stars === 3) ? 3 : 2;
}
