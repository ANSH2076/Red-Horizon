import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from './engine.js';

const DT = 1 / 60;
function launch() {
  const game = new engine.Game();
  game.start();
  assert.equal(game.chooseStory('begin'), true);
  assert.ok(game.state.flight, 'The guided flight needs its own progress state');
  return game;
}
function tick(game, seconds, input = {}) {
  for (let i = 0; i < Math.ceil(seconds / DT); i++) game.update(DT, input);
}
// This flies with the public player controls; it never moves the ship or grants gates.
export function pilotInput(game, pad = engine.PADS[0]) {
  const s = game.state, gate = engine.APPROACH_GATES[s.flight.gateIndex];
  const target = gate || {x: pad.x, y: engine.WORLD.groundY};
  const direction = target.x - s.ship.x - s.ship.vx * .85;
  return {
    left: direction < -9, right: direction > 9,
    thrust: !!gate && (s.ship.y > target.y || (s.ship.y > target.y - 28 && s.ship.vy > 8))
  };
}
export function flyRoute(game, pad = engine.PADS[0], maximumSeconds = 100) {
  const visits = [];
  for (let i = 0; i < maximumSeconds / DT && game.state.phase === 'descent'; i++) {
    const index = game.state.flight.gateIndex;
    game.update(DT, pilotInput(game, pad));
    if (game.state.flight.gateIndex > index) {
      assert.equal(game.state.flight.gateIndex, index + 1, 'One position cannot skip beacons');
      const gate = engine.APPROACH_GATES[index], ship = game.state.ship;
      assert.ok(Math.hypot(ship.x - gate.x, ship.y - gate.y) <= gate.radius + 2,
        `Beacon ${index + 1} advanced without the ship entering its circle`);
      visits.push(gate.id);
    }
  }
  assert.equal(game.state.phase, 'surface', 'The input-driven approach must reach the surface');
  return visits;
}

test('both input-flown beacon routes take about 30–42 seconds and keep the chosen destination', () => {
  assert.ok(engine.APPROACH_GATES?.length >= 4, 'A visible loose route is required');
  assert.ok(engine.FLIGHT_CONFIG, 'The renderer and native port need the flight balance contract');
  for (const pad of engine.PADS) {
    const game = launch();
    const visits = flyRoute(game, pad);
    assert.equal(visits.length, engine.APPROACH_GATES.length);
    assert.ok(game.state.flight.elapsed >= 30 && game.state.flight.elapsed <= 42,
      `${pad.id} approach took ${game.state.flight.elapsed.toFixed(2)} seconds`);
    assert.equal(game.state.landingPad, pad.id);
    assert.equal(game.state.flight.gatesPassed, engine.APPROACH_GATES.length);
    assert.equal(game.state.flight.completed, true);
    assert.equal(game.state.flight.assisted, false, 'Following the route should not need recovery');
  }
});

test('the steadier approach avoids repeated left-right corrections and long lateral detours', () => {
  for (const pad of engine.PADS) {
    const game = launch();
    let previousSide = 0, controlChanges = 0, previousVelocity = 0, trajectoryChanges = 0;
    let travel = 0, x = game.state.ship.x;
    for (let i = 0; i < 100 / DT && game.state.phase === 'descent'; i++) {
      const input = pilotInput(game, pad), side = Number(input.right) - Number(input.left);
      if (side && side !== previousSide) {
        if (previousSide) controlChanges++;
        previousSide = side;
      }
      game.update(DT, input);
      const ship = game.state.ship, velocity = Math.abs(ship.vx) > 25 ? Math.sign(ship.vx) : 0;
      if (velocity && velocity !== previousVelocity) {
        if (previousVelocity) trajectoryChanges++;
        previousVelocity = velocity;
      }
      travel += Math.abs(ship.x - x); x = ship.x;
    }
    assert.equal(game.state.landingPad, pad.id);
    assert.ok(controlChanges <= 3, `${pad.id} needed ${controlChanges} steering reversals`);
    assert.ok(trajectoryChanges <= 3, `${pad.id} reversed its course ${trajectoryChanges} times`);
    assert.ok(travel <= 1800, `${pad.id} took a ${travel.toFixed(1)}-pixel lateral detour`);
  }
});

test('touching the ground or a later beacon cannot bypass the active course', () => {
  const game = launch(), later = engine.APPROACH_GATES.at(-1);
  Object.assign(game.state.ship, {x: later.x, y: later.y, vx: 0, vy: 0});
  tick(game, .1);
  assert.equal(game.state.flight.gateIndex, 0);
  Object.assign(game.state.ship, {y: engine.WORLD.groundY - 1, vy: 150});
  tick(game, 1);
  assert.equal(game.state.phase, 'descent');
  assert.equal(game.state.flight.completed, false);
  assert.equal(game.state.flight.gatesPassed, 0);
  assert.ok(game.state.ship.y < engine.WORLD.groundY);
});

test('recovery guides a wrong-way pilot back through actual beacon positions', () => {
  const game = launch();
  tick(game, 18, {left: true, thrust: true});
  assert.equal(game.state.phase, 'descent');
  assert.equal(game.state.flight.assisted, true, 'A persistent wrong turn should call reserve help');
  const passed = game.state.flight.gatesPassed;
  const visits = flyRoute(game, engine.PADS[1], 100);
  assert.equal(visits.length + passed, engine.APPROACH_GATES.length);
  assert.equal(game.state.landingPad, 'habitat');
});

test('empty fuel can finish the whole corridor safely without new input', () => {
  const game = launch();
  game.state.ship.fuel = 0;
  for (let i = 0; i < 140 / DT && game.state.phase === 'descent'; i++) game.update(DT);
  assert.equal(game.state.phase, 'surface', 'Empty fuel must never strand a child');
  assert.equal(game.state.flight.gatesPassed, engine.APPROACH_GATES.length);
  assert.equal(game.state.flight.assisted, true);
  assert.equal(game.state.ship.fuel, 0, 'Reserve assistance must not pretend usable fuel refilled');
  assert.equal(game.state.ship.landed, true);
});

test('a final-pad approach lands on contact without a hidden minimum-duration wait', () => {
  const game = launch();
  Object.assign(game.state.flight, {gateIndex: engine.APPROACH_GATES.length,
    gatesPassed: engine.APPROACH_GATES.length, elapsed: 2});
  Object.assign(game.state.ship, {x: engine.PADS[0].x, y: engine.WORLD.groundY - .01, vx: 0, vy: 10});
  game.update(DT);
  assert.equal(game.state.phase, 'surface');
  assert.ok(game.state.flight.elapsed < 2.1);
});

test('story reading, pause, invalid time and background frames cannot skip the approach', () => {
  const game = new engine.Game(); game.start();
  const reading = JSON.stringify(game.state);
  tick(game, 3, {right: true, thrust: true});
  assert.equal(JSON.stringify(game.state), reading);
  game.chooseStory('begin'); tick(game, 2, {left: true});
  game.togglePause(); const paused = JSON.stringify(game.state);
  tick(game, 3, {right: true, thrust: true});
  assert.equal(JSON.stringify(game.state), paused);
  game.togglePause(); const before = JSON.stringify(game.state);
  for (const dt of [0, -1, NaN, Infinity]) game.update(dt, {right: true});
  assert.equal(JSON.stringify(game.state), before);
  const elapsed = game.state.flight.elapsed;
  game.update(1000, {right: true});
  assert.ok(game.state.flight.elapsed - elapsed <= .050001);
});

test('retry resets unfinished flight and preserves the landed welcome checkpoint', () => {
  const game = launch(); tick(game, 8, {right: true, thrust: true}); game.retry();
  assert.equal(game.state.flight.elapsed, 0);
  assert.equal(game.state.flight.gatesPassed, 0);
  assert.equal(game.state.ship.fuel, 100);
  assert.equal(game.state.story?.id, 'arrival');
  game.chooseStory('begin'); flyRoute(game);
  const landed = structuredClone(game.state.flight), x = game.state.player.x;
  game.chooseStory('continue'); tick(game, 1, {right: true}); game.retry();
  assert.deepEqual(game.state.flight, landed);
  assert.equal(game.state.player.x, x);
  assert.equal(game.state.story?.speaker, 'Jack · Engineer');
  assert.equal(game.state.crewVisible, true);
});

test('Jack personally welcomes a landing with one next story action and visible crew', () => {
  const game = launch(); flyRoute(game);
  assert.equal(game.state.story?.id, 'landing');
  assert.equal(game.state.story?.speaker, 'Jack · Engineer');
  assert.match(game.state.story.text, /welcome/i);
  assert.match(game.state.story.text, /battery|airlock/i);
  assert.equal(game.state.story.choices.length, 1);
  assert.equal(game.state.crewVisible, true);
  assert.equal(game.state.tasks.batteryDelivered, false);
});
