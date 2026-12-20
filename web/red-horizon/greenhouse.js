import { GameState as GreenhouseModel } from './members/stage4/GameState.js';
import { config } from './members/stage4/config.js';

export const GREENHOUSE_CONFIG = config;
const models = new WeakMap();
const clone = value => structuredClone(value);
const ok = (value, message = '') => ({ ok: value, message });

// The model is Sudarshan's. The adapter only maps campaign input and saves.
function modelFor(chapter) {
  if (!models.has(chapter)) {
    const model = new GreenhouseModel(config, chapter._initial);
    for (const entry of chapter._journal) model[entry.method](...entry.args);
    models.set(chapter, model);
  }
  return models.get(chapter);
}

function call(chapter, method, ...args) {
  const result = modelFor(chapter)[method](...args);
  const last = chapter._journal.at(-1);
  if (method === 'fly' && last?.method === method && last.args[0] === args[0] && last.args[1] === args[1]) {
    last.args[2] += args[2];
  } else chapter._journal.push({ method, args: clone(args) });
  if (result?.message) chapter.message = result.message;
  refresh(chapter);
  if (result?.ok && method === 'endInspection') chapter.message = chapter.view.foundCount
    ? 'Drone parked. Chloe is ready to compare the scanned clues.' : 'The drone is safe. We will protect the plants with the supplies left.';
  if (result?.ok && method === 'diagnose') chapter.message = 'The scans show gaps where air and water escape. Let us seal each one we can.';
  if (result?.ok && method === 'finish') chapter.message = chapter.view.result.success
    ? 'The greenhouse is sealed. The seedlings have a safe home.' : 'Some gaps remain. Chloe will grow a smaller harvest and the crew can still continue.';
  return result;
}

function refresh(chapter) {
  const model = modelFor(chapter);
  chapter.view = model.view();
  Object.assign(chapter, model.snapshot());
  chapter.complete = Boolean(chapter.flags.stage04Accepted);
  chapter.actions = [];
  const view = chapter.view;
  if (view.phase === 'briefing') chapter.actions.push({ id: 'begin', label: 'Send the drone', detail: 'Look for where air and water escaped.' });
  else if (view.phase === 'repair') {
    if (!chapter.flags.stage04DiagnosisMade && view.foundCount) {
      chapter.actions.push({ id: 'diagnose', label: 'Follow the clues', detail: 'Use the scans to make a repair plan.' });
    } else {
      const clue = chapter.flags.stage04DiagnosisMade && view.clues.find(item => !item.repaired && model.canAfford(item.cost));
      chapter.actions.push(clue
        ? { id: `repair:${clue.id}`, label: `Fix ${clue.label.toLowerCase()}`, detail: clue.clue + ' Chloe brings the repair kit.' }
        : { id: 'finish', label: 'Check the greenhouse together', detail: view.repairedCount === config.damage.length
          ? 'Our repairs keep air and water inside.' : 'Chloe will care for the plants with the repairs we could make.' });
    }
  } else if (view.phase === 'result' && !chapter.complete) {
    chapter.actions.push({ id: 'accept', label: 'Help the next room', detail: view.result.success ? 'The plants are protected.' : 'We can grow less food, but we can still continue.' });
  }
  const dock = config.drone.start;
  const canPark = view.foundCount > 0 && Math.hypot(view.drone.x - dock.x, view.drone.y - dock.y) < 80;
  chapter.prompt = view.phase === 'inspection'
    ? { key: 'E', label: canPark ? 'Park drone' : 'Scan nearby', x: view.drone.x * .82 + 70, y: view.drone.y * .60 + 92 }
    : null;
  chapter.canPark = canPark;
  return chapter;
}

export function createGreenhouse(resources = {}, flags = {}) {
  const supplied = Object.fromEntries(Object.keys(config.initialResources).filter(key => key in resources).map(key => [key, resources[key]]));
  const chapter = { _initial: { resources: clone(supplied), flags: clone(flags) }, _journal: [], _pressed: false,
    view: null, resources: {}, flags: {}, actions: [], complete: false, actorOwned: true,
    prompt: null, message: 'Chloe: The seedlings need a sealed home. Scan the walls to find the gaps.' };
  return refresh(chapter);
}

export function actGreenhouse(chapter, action) {
  if (chapter.complete || chapter.paused) return ok(false);
  const methods = { begin: 'beginInspection', 'end-inspection': 'endInspection', diagnose: 'diagnose', finish: 'finish', retry: 'retry', accept: 'accept' };
  if (action.startsWith('repair:')) return call(chapter, 'repair', action.slice(7));
  return methods[action] ? call(chapter, methods[action]) : ok(false);
}

export function retryGreenhouse(chapter) {
  if (chapter.view.phase === 'inspection') {
    call(chapter, 'endInspection'); call(chapter, 'finish');
  } else if (chapter.view.phase === 'repair') call(chapter, 'finish');
  return actGreenhouse(chapter, 'retry');
}

export function updateGreenhouse(chapter, dt, input = {}) {
  if (chapter.complete || chapter.paused || !Number.isFinite(dt) || dt <= 0) return chapter;
  const pressed = Boolean(input.interact) && !chapter._pressed;
  chapter._pressed = Boolean(input.interact || input.use);
  if (chapter.view.phase === 'inspection') {
    if (pressed) {
      call(chapter, chapter.canPark ? 'endInspection' : 'scan');
      if (chapter.view.phase === 'inspection' && chapter.view.foundCount === config.damage.length) call(chapter, 'endInspection');
    }
    if (chapter.view.phase === 'inspection') call(chapter, 'fly', Number(Boolean(input.right)) - Number(Boolean(input.left)),
      Number(Boolean(input.down)) - Number(Boolean(input.up)), Math.min(dt, .05));
  }
  return refresh(chapter);
}
