import config from '../data/return.json' with { type: 'json' };
export { drawReturn } from './final-draw.js';

export const RETURN_OBJECTS = {
  weather: { id: 'weather', label: 'Check departure weather', x: 185, y: 185, radius: config.interactionRadius },
  supplies: { id: 'supplies', label: 'Prepare return supplies', x: 475, y: 345, radius: config.interactionRadius },
  crew: { id: 'crew', label: 'Prepare the crew', x: 720, y: 185, radius: config.interactionRadius },
  lander: { id: 'lander', label: 'Launch for Earth', x: 825, y: 425, radius: config.interactionRadius },
  facts: { id: 'facts', label: 'Why this matters', x: 120, y: 400, radius: config.interactionRadius },
};

const tell = (state, message) => {
  state.message = message;
  state.messageTime = config.messageSeconds;
};
const needsContainment = state => state.flags.sampleCollected && !state.flags.sampleSealed && !state.flags.returnSampleContained;

function readiness(state) {
  state.readiness = {
    weather: Boolean(state.flags.returnWeatherCleared),
    supplies: Object.entries(state.requirements).every(([key, amount]) => state.resources[key] >= amount),
    crew: Boolean(state.flags.returnCrewServiced) && state.resources.crewHealth >= config.minimumCrewHealth && !needsContainment(state),
  };
  state.flags.returnSuppliesReady = state.readiness.supplies;
  state.flags.returnCrewReady = state.readiness.crew;
  state.targetId = ['weather', 'supplies', 'crew'].find(key => !state.readiness[key]) ?? 'lander';
  if (state.process) state.targetId = state.process.kind;
}

export function createReturnState(resources = {}, flags = {}) {
  const savedResources = { ...config.defaults, ...structuredClone(resources) };
  for (const [key, amount] of Object.entries(savedResources)) {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      throw new TypeError(`Invalid resource ${key}: expected a finite nonnegative number`);
    }
  }
  const savedFlags = structuredClone(flags);
  const requirements = { ...config.requiredSupplies };
  for (const [flag, increases] of Object.entries(config.consequences)) {
    if (savedFlags[flag]) for (const [key, amount] of Object.entries(increases)) requirements[key] += amount;
  }
  const arrived = Boolean(savedFlags.returnedToEarth);
  const launched = Boolean(savedFlags.returnLaunched);
  const state = {
    resources: savedResources, flags: savedFlags, paused: false, time: 0,
    prompt: null, message: 'Prepare weather, supplies, and crew. The return cache is finite; using it takes time.',
    messageTime: config.messageSeconds,
    checkpoint: 'return:arrival',
    complete: arrived, phase: arrived ? 'arrived' : launched ? 'cruise' : 'preflight',
    weatherProgress: savedFlags.returnWeatherCleared ? 1 : 0,
    departureProgress: arrived || launched ? 1 : 0, journeyProgress: arrived ? 1 : 0,
    process: null, lastCompletedProcess:null, readiness: {}, targetId: 'weather', requirements,
    reserveSupplies: { ...config.cachedSupplies }, reserveUsed: {}, serviceTime: 0,
    facts: structuredClone(config.facts),
  };
  readiness(state);
  return state;
}

function nearest(player) {
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) return null;
  return Object.values(RETURN_OBJECTS).find(object => Math.hypot(player.x - object.x, player.y - object.y) <= object.radius) ?? null;
}

function startProcess(state, kind, duration, message, extra = {}) {
  state.process = { kind, progress: 0, duration, ...extra };
  state.prompt = null;
  state.targetId = kind;
  tell(state, message);
}

function finishProcess(state) {
  const process = state.process;
  if (process.kind === 'weather') {
    state.flags.returnWeatherCleared = true;
    state.weatherProgress = 1;
    tell(state, 'Weather window confirmed. The departure route is ready.');
  } else if (process.kind === 'supplies') {
    for (const [key, amount] of Object.entries(process.transfer)) {
      state.resources[key] += amount;
      state.reserveSupplies[key] -= amount;
      state.reserveUsed[key] = (state.reserveUsed[key] ?? 0) + amount;
    }
    state.flags.returnReserveUsed = true;
    state.flags.returnSuppliesLoaded = true;
    tell(state, 'The crew loaded only the missing supplies from the finite return cache. Less surplus remains for home.');
  } else if (process.kind === 'crew') {
    state.resources.crewHealth = Math.max(state.resources.crewHealth, config.minimumCrewHealth);
    state.flags.returnCrewServiced = true;
    if (process.containSample) state.flags.returnSampleContained = true;
    tell(state, process.containSample
      ? 'Crew rested and double-bagged the unsealed sample. Earlier contamination history stays in the mission record.'
      : 'Crew rest and safety service complete. Everyone is ready for the return.');
  }
  state.checkpoint = `return:${process.kind}`;
  state.lastCompletedProcess={kind:process.kind,time:state.time};
  state.process = null;
  readiness(state);
}

export function updateReturn(state, dt, input = {}, player) {
  // Actor movement and the E key edge belong to the parent campaign controller.
  if (state.paused || state.complete || !Number.isFinite(dt) || dt <= 0) return state;
  const step = Math.min(dt, config.maxStepSeconds);
  state.time += step;
  state.messageTime = Math.max(0, state.messageTime - step);
  if (state.phase === 'preflight') {
    if (state.process) {
      state.serviceTime += step;
      state.process.progress = Math.min(1, state.process.progress + step / state.process.duration);
      if (state.process.kind === 'weather') state.weatherProgress = state.process.progress;
      if (state.process.progress >= 1 - Number.EPSILON * 100) finishProcess(state);
    }
    readiness(state);
    const object = state.process ? null : nearest(player);
    state.prompt = object ? { key: 'E', label: object.label, x: object.x, y: object.y } : null;
  } else if (state.phase === 'departing') {
    state.prompt = null;
    state.departureProgress = Math.min(1, state.departureProgress + step / config.durations.departure);
    if (state.departureProgress >= 1 - Number.EPSILON * 100) {
      state.departureProgress = 1;
      state.phase = 'cruise';
      tell(state, 'Ascent complete. Months pass on our imagined journey, shown here in seconds.');
    }
  } else if (state.phase === 'cruise') {
    const skip=Boolean(input.interact||input.skip||input.pointer?.pressed||input.shoot);
    state.journeyProgress = skip?1:Math.min(1, state.journeyProgress + step / config.durations.journey);
    if (state.journeyProgress >= 1 - Number.EPSILON * 100) {
      state.journeyProgress = 1;
      state.phase = 'arrived';
      state.complete = true;
      state.flags.returnedToEarth = true;
      state.checkpoint = 'return:earth-arrival';
      tell(state, 'Earth arrival! The whole team brought the mission home.');
    }
  }
  return state;
}

export function interactReturn(state, player) {
  if (state.paused || state.complete || state.phase !== 'preflight') return { handled: false, action: null };
  const object = nearest(player);
  if (!object) return { handled: false, action: null };
  if (state.process) {
    tell(state, 'The crew is working. Watch the progress indicator; there is no need to press E again.');
    return { handled: true, action: 'busy' };
  }
  readiness(state);
  const kind = object.id;
  if (kind === 'facts') {
    tell(state, config.facts.map(fact => fact.text).join(' '));
  } else if (kind === 'weather') {
    if (state.readiness.weather) tell(state, 'The departure weather window is already confirmed.');
    else {
      const duration = state.flags.stormCleared ? config.durations.stormCleared
        : state.flags.dustStormWarning ? config.durations.stormWarning : config.durations.weather;
      startProcess(state, kind, duration, state.flags.dustStormWarning && !state.flags.stormCleared
        ? 'The earlier dust-storm warning means a longer weather-window wait. The crew will check automatically.'
        : 'Checking a safe weather window. The crew will finish this check automatically.');
    }
  } else if (kind === 'supplies') {
    if (state.readiness.supplies) tell(state, 'Your carried supplies already cover the return. The finite cache stays untouched.');
    else {
      const transfer = Object.fromEntries(Object.entries(state.requirements).map(([key, amount]) =>
        [key, Math.min(Math.max(0, amount - state.resources[key]), state.reserveSupplies[key])]));
      startProcess(state, kind, config.durations.supplies,
        'Loading missing supplies from the finite cached return reserve takes time and reduces surplus. Earlier greenhouse and power damage can require more.', { transfer });
    }
  } else if (kind === 'crew') {
    if (state.readiness.crew) tell(state, 'The crew is healthy and the sample containment check is ready.');
    else {
      const containSample = Boolean(needsContainment(state));
      const duration = config.durations.crew + (state.resources.crewHealth < config.minimumCrewHealth ? config.durations.restExtra : 0)
        + (containSample ? config.durations.sampleExtra : 0);
      startProcess(state, kind, duration, containSample
        ? 'The crew is resting and double-bagging the unsealed sample. Containment adds service time.'
        : 'The crew is resting and completing safety service. Health will recover when this finishes.', { containSample });
    }
  } else if (kind === 'lander') {
    if (!Object.values(state.readiness).every(Boolean)) {
      tell(state, 'Departure needs a confirmed weather window, enough return supplies, and a ready crew. Follow the next station marker.');
      return { handled: true, action: 'blocked' };
    }
    for (const [key, amount] of Object.entries(state.requirements)) state.resources[key] -= amount;
    state.flags.returnLaunched = true;
    state.phase = 'departing';
    state.checkpoint = 'return:launch';
    state.prompt = null;
    state.endingSummary = {
      resourcesRemaining: structuredClone(state.resources), cacheRemaining: structuredClone(state.reserveSupplies),
      reserveUsed: structuredClone(state.reserveUsed), serviceTime: state.serviceTime,
      greenhouseDamaged: Boolean(state.flags.greenhouseDamaged), powerShortage: Boolean(state.flags.powerShortage),
    };
    tell(state, 'Return supplies committed once. Lifting off! Our short return animation is compressed fiction; real Mars travel takes months.');
    return { handled: true, action: 'launch' };
  }
  return { handled: true, action: kind };
}
