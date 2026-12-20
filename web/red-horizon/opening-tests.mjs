import test from 'node:test';
import assert from 'node:assert/strict';
import {Game, APPROACH_GATES, PADS, WORLD, OBJECTS} from './engine.js';
import * as engine from './engine.js';
import {chooseNarrative, recordChapter} from './narrative.js';

const DT = 1 / 60;
async function openingApi() {
  const api = await import('./opening.js').catch(() => null);
  assert.ok(api?.createOpening && api?.updateOpening,
    'The opening needs deterministic, serializable cue and effect functions');
  return api;
}
function launch(options) {
  const game = new Game(options); game.start(); game.chooseStory('begin');
  assert.ok(game.state.opening, 'A new approach must own its opening state');
  return game;
}
function tick(game, seconds, input = {}) {
  for (let n = 0; n < Math.ceil(seconds / DT); n++) game.update(DT, input);
}
const telemetry = extra => ({elapsed: 0, gateIndex: 0, completed: false,
  recovering: false, fault: false, x: 1120, y: 45, vx: 18, vy: 12,
  throttle: 0, steer: 0, ...extra});

test('opening effect updates are pure, serializable and frozen by invalid time', async () => {
  const {createOpening, updateOpening} = await openingApi();
  const before = createOpening(), snapshot = JSON.stringify(before);
  const next = updateOpening(before, DT, telemetry({elapsed: 2, steer: 1, throttle: 1}));
  assert.equal(JSON.stringify(before), snapshot, 'Updating effects mutated the checkpoint input');
  assert.ok(next.gust > 0 && next.bank > 0 && next.enginePulse > 0);
  assert.deepEqual(JSON.parse(JSON.stringify(next)), next);
  for (const dt of [0, -1, NaN, Infinity]) {
    assert.deepEqual(updateOpening(next, dt, telemetry({elapsed: 80, completed: true})), next);
  }
});

test('piloting begins at once and the first crew cue arrives without another modal', () => {
  const game = launch(), x = game.state.ship.x;
  tick(game, .6, {left: true});
  assert.equal(game.state.story, null);
  assert.ok(game.state.ship.x < x);
  assert.equal(game.state.opening.cue?.id, 'approach');
  assert.match(game.state.message, /Emma/);
  assert.equal(game.state.flight.gatesPassed, 0);
});

test('gusts move the ship while steering and thrust have visible control responses', async () => {
  const {createOpening, updateOpening} = await openingApi();
  const gust = launch(), calm = launch();
  const effect = updateOpening(createOpening(), DT, telemetry({elapsed: 2}));
  assert.ok(effect.gust > 0);
  gust.state.opening = effect;
  for (const game of [gust, calm]) Object.assign(game.state.ship, {vx: 0, vy: 0});
  gust.update(1 / 120); calm.update(1 / 120);
  assert.ok(gust.state.ship.vx > calm.state.ship.vx, 'A wind cue needs a physical response');
  const left = launch(), right = launch();
  tick(left, .8, {left: true}); tick(right, .8, {right: true, thrust: true});
  assert.ok(left.state.opening.bank < 0 && right.state.opening.bank > 0);
  assert.ok(right.state.opening.enginePulse > .9);
  assert.ok(right.state.ship.y < left.state.ship.y, 'Space must still change lift');
});

test('the booster warning matches weakened thrust, then visibly returns to full thrust', () => {
  const game = launch(); tick(game, 6.2, {left: true, thrust: true});
  assert.equal(game.state.ship.fault, true);
  assert.equal(game.state.ship.throttle, .4);
  assert.equal(game.state.opening.beat, 'booster');
  assert.equal(game.state.opening.cue?.id, 'booster-fault');
  assert.ok(game.state.opening.enginePulse < .55);
  tick(game, 2.2, {left: true, thrust: true});
  assert.equal(game.state.ship.fault, false);
  assert.equal(game.state.ship.throttle, 1);
  assert.ok(game.state.opening.enginePulse > .95);
  assert.ok(game.state.opening.seen.includes('booster-restored'));
});

test('dust follows course progress, crew lights improve its visibility, and clearing the turn settles it', async () => {
  const {createOpening, updateOpening} = await openingApi();
  let clear = createOpening(), dusty = createOpening();
  for (let i = 0; i < 2 / DT; i++) {
    clear = updateOpening(clear, DT, telemetry({elapsed: 30}));
    dusty = updateOpening(dusty, DT, telemetry({elapsed: 30, gateIndex: 2}));
  }
  assert.equal(clear.dust, 0, 'A timer cannot pretend the pilot entered the dust belt');
  assert.ok(dusty.dust > .5 && dusty.dust <= .6);
  assert.equal(dusty.beaconBoost, false);
  const thick = dusty.dust;
  for (let i = 0; i < 4 / DT; i++) dusty = updateOpening(dusty, DT, telemetry({elapsed: 34, gateIndex: 2}));
  assert.equal(dusty.beaconBoost, true);
  assert.ok(dusty.dust < thick);
  for (let i = 0; i < 5 / DT; i++) dusty = updateOpening(dusty, DT, telemetry({elapsed: 39, gateIndex: 3}));
  assert.ok(dusty.dust < .05);
  assert.equal(dusty.beaconBoost, true, 'The ground crew keeps the pad lights ready');
});

test('each input-flown route reaches the setpieces and lands without a timed hold', () => {
  for (const pad of PADS) {
    const game = launch();
    for (let n = 0; n < 80 / DT && game.state.phase === 'descent'; n++) {
      const s = game.state, gate = APPROACH_GATES[s.flight.gateIndex];
      const target = gate || {x: pad.x, y: WORLD.groundY};
      const direction = target.x - s.ship.x - s.ship.vx * .85;
      game.update(DT, {left: direction < -9, right: direction > 9,
        thrust: !!gate && (s.ship.y > target.y || (s.ship.y > target.y - 28 && s.ship.vy > 8))});
      if (s.phase === 'descent') assert.equal(s.story, null, 'Radio must not request a flight choice');
    }
    assert.equal(game.state.phase, 'surface');
    assert.equal(game.state.landingPad, pad.id);
    assert.ok(game.state.flight.elapsed >= 30 && game.state.flight.elapsed <= 42);
    assert.equal(game.state.flight.assisted, false);
    assert.equal(game.state.flight.gatesPassed, 5);
    for (const id of ['approach', 'booster-fault', 'booster-restored', 'dust-wall',
      'beacons-boosted', 'through-dust', 'final-turn', 'pads-ready', 'landing-flare', 'touchdown']) {
      assert.ok(game.state.opening.seen.includes(id), `${pad.id} route missed the ${id} beat`);
    }
    assert.equal(new Set(game.state.opening.seen).size, game.state.opening.seen.length);
    assert.equal(game.state.opening.beat, 'landed');
    assert.equal(game.state.opening.landingFlare, 1);
    assert.equal(game.state.story?.speaker, 'Jack · Engineer');
  }
});

test('reading, pausing and retry preserve opening state without queued hazard jumps', () => {
  const reading = new Game(); reading.start();
  assert.ok(reading.state.opening);
  const initial = JSON.stringify(reading.state.opening); tick(reading, 30, {thrust: true});
  assert.equal(JSON.stringify(reading.state.opening), initial);
  const game = launch(); tick(game, 6.1, {left: true, thrust: true});
  game.togglePause(); const paused = JSON.stringify(game.state); tick(game, 15, {right: true});
  assert.equal(JSON.stringify(game.state), paused);
  game.togglePause(); game.retry();
  assert.equal(game.state.opening.cueSerial, 0);
  assert.deepEqual(game.state.opening.seen, []);
  assert.equal(game.state.opening.dust, 0);
  game.chooseStory('begin'); tick(game, .6);
  assert.equal(game.state.opening.cue?.id, 'approach');
});

test('empty fuel still flies through the setpieces and preserves landed effects on retry', () => {
  const game = launch(); game.state.ship.fuel = 0;
  for (let n = 0; n < 140 / DT && game.state.phase === 'descent'; n++) game.update(DT);
  assert.equal(game.state.phase, 'surface');
  assert.equal(game.state.ship.fuel, 0);
  assert.equal(game.state.flight.gatesPassed, 5);
  assert.equal(game.state.flight.assisted, true);
  assert.equal(game.state.opening.beat, 'landed');
  const landed = structuredClone(game.state.opening);
  game.chooseStory('continue'); tick(game, 1, {right: true}); game.retry();
  assert.deepEqual(game.state.opening, landed);
});

test('landing earns its sourced gravity discovery once, before saving the safe checkpoint', () => {
  const game = launch();
  assert.equal(game.state.mission.discoveries.some(card => card.id === 'v3-gravity'), false);
  Object.assign(game.state.flight, {gateIndex: 5, gatesPassed: 5});
  Object.assign(game.state.ship, {x: PADS[0].x, y: WORLD.groundY - .01, vx: 0, vy: 10});
  game.update(DT);
  const cards = game.state.mission.discoveries.filter(card => card.id === 'v3-gravity');
  assert.equal(cards.length, 1, 'A completed landing must earn the landing discovery');
  assert.ok(cards[0].recordId && cards[0].units && cards[0].sourceUrl);
  const score = game.state.mission.resources.scienceScore;
  game.chooseStory('continue'); game.retry();
  assert.equal(game.state.mission.discoveries.filter(card => card.id === 'v3-gravity').length, 1);
  assert.equal(game.state.mission.resources.scienceScore, score);
});

test('physical retry preserves wrong-first learning, corrected reasoning and chapter visits without adding attempts', () => {
  const game = launch(); game.state.phase = 'interior'; game.saveCheckpoint('physical stop');
  const supplies = structuredClone(game.state.mission.resources);
  let memory = game.state.mission.narrative;
  recordChapter(memory, 'landing'); recordChapter(memory, 'circuit');
  chooseNarrative(memory, 'circuit-evidence', 'clean-glass');
  game.retry(); memory = game.state.mission.narrative;
  assert.deepEqual(memory.visits, ['landing', 'circuit']);
  assert.deepEqual(memory.decisions['circuit-evidence'],
    {attempts: 1, mistakes: 1, resolved: false, lastChoice: 'clean-glass'});
  game.saveCheckpoint('reasoning check');
  chooseNarrative(memory, 'circuit-evidence', 'trace-inverter');
  game.retry(); game.retry(); memory = game.state.mission.narrative;
  assert.deepEqual(memory.decisions['circuit-evidence'],
    {attempts: 2, mistakes: 1, resolved: true, lastChoice: 'trace-inverter'});
  assert.deepEqual(memory.visits, ['landing', 'circuit']);
  assert.deepEqual(game.state.mission.resources, supplies);
});

test('mission difficulty and supplied seed serialize, fresh missions get fresh seeds, and retry replays the same approach', () => {
  const a = new Game({difficulty: 'hard', seed: 1644});
  const b = new Game({difficulty: 'hard', seed: 1644});
  assert.deepEqual(a.state.mission.settings, {difficulty: 'hard'});
  assert.equal(a.state.mission.seed, 1644);
  assert.deepEqual(a.state, b.state);
  assert.deepEqual(JSON.parse(JSON.stringify(a.state.mission.settings)), a.state.mission.settings);
  assert.equal(new Game({difficulty: 'unknown', seed: 0}).state.mission.settings.difficulty, 'normal');
  assert.notEqual(new Game().state.mission.seed, new Game().state.mission.seed);
  a.start(); a.chooseStory('begin'); tick(a, 3, {left: true, thrust: true});
  const flown = {ship: structuredClone(a.state.ship), opening: structuredClone(a.state.opening)};
  a.retry();
  assert.equal(a.state.mission.seed, 1644);
  assert.equal(a.state.mission.settings.difficulty, 'hard');
  a.chooseStory('begin'); tick(a, 3, {left: true, thrust: true});
  assert.deepEqual({ship: a.state.ship, opening: a.state.opening}, flown);
  Object.assign(a.state.flight, {gateIndex: 5, gatesPassed: 5});
  Object.assign(a.state.ship, {x: PADS[0].x, y: WORLD.groundY - .01, vx: 0, vy: 10});
  a.update(DT); a.chooseStory('continue'); a.retry();
  assert.equal(a.state.mission.seed, 1644);
  assert.equal(a.state.mission.settings.difficulty, 'hard');
});

test('hard and extreme flight narrow the actual gate test while keeping base course geometry immutable', () => {
  for (const difficulty of ['normal', 'hard', 'extreme']) {
    const game = launch({difficulty, seed: 73});
    Object.assign(game.state.ship, {x: APPROACH_GATES[0].x + 58, y: 110, vx: 0, vy: 0});
    game.update(1 / 120);
    assert.equal(game.state.flight.gatesPassed, difficulty === 'normal' ? 1 : 0,
      `${difficulty} must use its own physical beacon radius`);
  }
  assert.equal(typeof engine.flightGate, 'function');
  const hard = launch({difficulty: 'hard', seed: 73});
  const effective = engine.flightGate(hard);
  assert.equal(effective.radius, 52);
  effective.radius = 999;
  assert.equal(APPROACH_GATES[0].radius, 65);
  assert.equal(engine.flightGate(hard.state, 0).radius, 52);
});

test('difficulty changes physical gust response and delays reserve help while empty fuel still gets immediate help', () => {
  const ships = [];
  for (const difficulty of ['normal', 'hard', 'extreme']) {
    const game = launch({difficulty, seed: 73});
    game.state.ship.vx = 0; game.state.opening.gust = 4;
    game.update(1 / 120); ships.push(game.state.ship.vx);
    Object.assign(game.state.flight, {stalled: 9, bestDistance: 0, gateElapsed: 10});
    game.update(1 / 120);
    assert.equal(game.state.flight.recovering, difficulty === 'normal');
    game.state.ship.fuel = 0; game.update(1 / 120);
    assert.equal(game.state.flight.recovering, true);
  }
  assert.ok(Math.abs(ships[1] / ships[0] - 1.6) < .000001);
  assert.ok(Math.abs(ships[2] / ships[0] - 2.4) < .000001);
});

test('hard and extreme approaches remain input-flyable and recover safely with empty fuel', () => {
  for (const difficulty of ['hard', 'extreme']) {
    const game = launch({difficulty, seed: 701});
    for (let n = 0; n < 100 / DT && game.state.phase === 'descent'; n++) {
      const s = game.state, index = s.flight.gateIndex;
      const gate = APPROACH_GATES[index], target = gate || PADS[1];
      const direction = target.x - s.ship.x - s.ship.vx * .85;
      game.update(DT, {left: direction < -9, right: direction > 9,
        thrust: !!gate && (s.ship.y > target.y || (s.ship.y > target.y - 28 && s.ship.vy > 8))});
      if (s.flight.gateIndex > index) {
        const effective = engine.flightGate(s, index);
        assert.ok(Math.hypot(s.ship.x - effective.x, s.ship.y - effective.y) <= effective.radius + 2);
      }
    }
    assert.equal(game.state.phase, 'surface', `${difficulty} controls should finish the course`);
    assert.equal(game.state.landingPad, 'habitat');
    assert.equal(game.state.flight.assisted, false);
    const empty = launch({difficulty, seed: 701}); empty.state.ship.fuel = 0;
    for (let n = 0; n < 140 / DT && empty.state.phase === 'descent'; n++) empty.update(DT);
    assert.equal(empty.state.phase, 'surface', `${difficulty} must preserve safe empty-fuel recovery`);
    assert.equal(empty.state.flight.gatesPassed, 5);
    assert.equal(empty.state.mission.seed, 701);
  }
});

test('walking into a powered airlock enters once, while unpowered and unread landing states stay outside', () => {
  const game = launch();
  Object.assign(game.state.flight, {gateIndex: 5, gatesPassed: 5});
  Object.assign(game.state.ship, {x: PADS[0].x, y: WORLD.groundY - .01, vx: 0, vy: 10});
  game.update(DT);
  Object.assign(game.state.player, OBJECTS.airlock);
  game.state.tasks.batteryDelivered = true;
  tick(game, .2, {up: true});
  assert.equal(game.state.phase, 'surface', 'Reading the landing welcome must freeze the doorway');
  game.chooseStory('continue'); game.state.tasks.batteryDelivered = false;
  tick(game, .2);
  assert.equal(game.state.phase, 'surface', 'An unpowered airlock must stay closed');
  game.state.tasks.batteryDelivered = true;
  game.update(DT, {up: true});
  assert.equal(game.state.phase, 'interior', 'Walking near the powered airlock needs no E press');
  assert.equal(game.state.story?.id, 'cabin');
  assert.equal(game.state.checkpoint, 'interior');
  game.chooseStory('continue'); tick(game, .5);
  assert.equal(game.state.phase, 'interior');
  assert.equal(game.state.story, null);
});

test('the handover doorway waits for its dialogue, then walking through hands off exactly once', () => {
  const game = launch();
  Object.assign(game.state, {phase: 'interior', air: 99.95, power: 'air'});
  game.state.tasks.airFixed = true;
  Object.assign(game.state.player, OBJECTS.exit);
  game.update(DT);
  assert.equal(game.state.phase, 'handover');
  assert.equal(game.state.story?.id, 'handover');
  game.interact(); tick(game, .2, {right: true});
  assert.equal(game.state.phase, 'handover', 'The dialogue must guard both automatic and explicit door actions');
  game.chooseStory('continue'); game.update(DT, {right: true});
  assert.equal(game.state.phase, 'greenhouse');
  assert.equal(game.state.story?.id, 'greenhouse:intro');
  tick(game, .5, {right: true, interact: true});
  assert.equal(game.state.mission.history.filter(phase => phase === 'greenhouse').length, 1);
});
