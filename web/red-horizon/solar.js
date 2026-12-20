import { GameState as SolarState, FLAG_DEFAULTS } from './members/stage6/GameState.js';
import { Spacewalk } from './members/stage6/spacewalk.js';
import { config } from './members/stage6/config.js';

export const SOLAR_CONFIG = config;
const models = new WeakMap();
const clone = value => structuredClone(value);
const result = (ok, message = '') => ({ ok, message });

function modelFor(chapter) {
  if (!models.has(chapter)) {
    const state = new SolarState(config, chapter._snapshot);
    models.set(chapter, { state, walk: new Spacewalk(state, config) });
  }
  return models.get(chapter);
}

function refresh(chapter) {
  const { state, walk } = modelFor(chapter);
  const snapshot = state.snapshot();
  delete snapshot.solarGenerationPerSecond;
  chapter._snapshot = snapshot;
  chapter.view = walk.view();
  chapter.resources = Object.fromEntries(Object.keys(config.initialResources).map(key => [key, snapshot[key]]));
  chapter.flags = { ...chapter._externalFlags, ...snapshot.flags };
  if (chapter._keptShortage) chapter.flags.powerShortagePending = chapter.flags.stage06PoorCleaning = true;
  chapter.suitOxygen = snapshot.suitOxygen;
  chapter.solarEfficiency = snapshot.solarEfficiency;
  chapter.solarGeneration = state.getPowerGeneration();
  chapter.actions = [];
  const view = chapter.view;
  if (view.phase === 'investigate' && !chapter.complete) {
    if (!snapshot.flags.panelDustClue) chapter.actions.push({ id: 'clue:dust', label: 'Look at the panel camera', detail: 'A brown coat covers the glass.' });
    else if (!snapshot.flags.panelOutputClue) chapter.actions.push({ id: 'clue:output', label: 'Check the power trace', detail: 'Less light reached the cells after the storm.' });
    else if (!snapshot.flags.solarDustDiagnosed) chapter.actions.push({ id: 'diagnose', label: 'Dust is blocking sunlight', detail: 'Cleaning the glass can help. It cannot clear the sky.' });
    else if (!snapshot.flags.solarEvaAllClear) chapter.actions.push({ id: 'all-clear', label: 'Read the gust all-clear', detail: 'We stayed inside. The simulated storm has now passed.' });
    else if (state.canSpend(config.effects.departureCost)) chapter.actions.push({ id: 'start', label: 'Clip on and go', detail: 'Jack checks the suit. Clear dust as you move. Reinsert the two loose plugs.' });
    else chapter.actions.push({ id: 'accept', label: 'Keep the crew inside', detail: 'Supplies are too low for a walk. We will use backup power later.' });
  } else if (view.phase === 'result' && !chapter.complete) {
    chapter.actions.push({ id: 'accept', label: 'Keep this power output', detail: view.outcome === 'success' ? 'Light reaches the cells and both connectors carry power.' : 'Some dust or connector faults remain. Backup power will help later.' });
  }
  chapter.brushing = false;
  const connector = view.connectors.find(item => item.x === view.position.x && item.y === view.position.y && !item.repaired);
  chapter.prompt = view.phase === 'active' && !view.repair && (view.mustReturn || connector)
    ? { key: 'E', label: view.mustReturn ? 'Return to hatch' : 'Reinsert the isolated plug', x: 143 + view.position.x * 102, y: 175 + view.position.y * 69 }
    : null;
  return chapter;
}

export function createSolar(resources = {}, flags = {}) {
  const supplied = Object.fromEntries(Object.keys(config.initialResources).filter(key => key in resources).map(key => [key, resources[key]]));
  const knownFlags = Object.fromEntries(Object.keys(FLAG_DEFAULTS).filter(key => key in flags).map(key => [key, flags[key]]));
  const chapter = { _snapshot: { ...supplied, flags: knownFlags }, _externalFlags: clone(flags), _pressed: false, _pointerPressed:false,
    resources: {}, flags: {}, view: null, actions: [], complete: false, brushing: false, actorOwned: true,
    prompt: null, message: 'Jack: We stayed sheltered. Let us check the dust and isolated connector faults.' };
  return refresh(chapter);
}

export function actSolar(chapter, action) {
  if (chapter.complete || chapter.paused) return result(false);
  const { state, walk } = modelFor(chapter);
  let success = false;
  if (action.startsWith('clue:')) success = walk.collectClue(action.slice(5));
  else if (action === 'diagnose') success = walk.diagnose();
  else if (action === 'all-clear') success = walk.confirmAllClear();
  else if (action === 'start') success = walk.start();
  else if (action === 'return') success = walk.returnHome();
  else if (action === 'retry') success = walk.retry();
  else if (action === 'accept' && walk.view().phase === 'result') success = chapter.complete = true;
  else if (action === 'accept' && walk.view().phase === 'investigate' && state.flag('solarDustDiagnosed') && !state.canSpend(config.effects.departureCost)) {
    chapter.complete = true; chapter._keptShortage = true; success = true;
  }
  if (success) chapter.message = action === 'diagnose' ? 'Dust blocks light. A clean panel can make more power.'
    : action === 'all-clear' ? 'Emma: Gust all-clear received. Our simulated storm is over. Jack has isolated the connector training circuits.'
      : action === 'start' ? 'Move along the panels to clear dust. Reinsert the two loose plugs. The tether leads home.'
      : action === 'return' ? 'Follow the tether. Your cleaned panels are saved.'
        : action === 'retry' ? 'Fresh suit supply. Earlier cleaning stays.' : '';
  refresh(chapter);
  return result(Boolean(success), chapter.message);
}

export function retrySolar(chapter) {
  const { walk } = modelFor(chapter);
  if (['active', 'returning'].includes(chapter.view.phase)) {
    actSolar(chapter, 'return');
    chapter.message = 'Returning safely first. Your cleaned panels are saved.';
    return result(true, chapter.message);
  }
  return actSolar(chapter, 'retry');
}

export function updateSolar(chapter, dt, input = {}) {
  if (chapter.complete || chapter.paused || !Number.isFinite(dt) || dt <= 0) return chapter;
  const { walk } = modelFor(chapter);
  const pressed = Boolean(input.interact) && !chapter._pressed;
  chapter._pressed = Boolean(input.interact || input.use);
  const pointerPressed = Boolean(input.pointer?.pressed) && !chapter._pointerPressed;
  chapter._pointerPressed = Boolean(input.pointer?.pressed);
  const dx = Number(Boolean(input.right)) - Number(Boolean(input.left));
  const dy = Number(Boolean(input.down)) - Number(Boolean(input.up));
  const view = walk.view();
  if ((pressed || pointerPressed) && view.phase === 'active' && !view.mustReturn) walk.interact(pointerPressed ? input.pointer : undefined);
  if (view.phase === 'active' && view.mustReturn) {
    chapter.brushing = false; walk.returnHome(); chapter.message = 'Suit supply low. The tether guides you home.';
  }
  walk.advance(Math.min(dt, .05), { dx, dy });
  return refresh(chapter);
}
