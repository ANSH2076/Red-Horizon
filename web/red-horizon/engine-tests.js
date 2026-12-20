import {Game, WORLD, PADS, APPROACH_GATES, TOPDOWN, OBJECTS} from './engine.js';
import {solveStationInputs} from '../../tools/mission_qa_routes.mjs';

export function runEngineTests() {
  const results = [];
  function test(name, run) {
    try { run(); results.push({name, pass: true}); }
    catch (error) { results.push({name, pass: false, error: error.message}); }
  }
  function assert(value, message) { if (!value) throw new Error(message); }
  function tick(game, seconds, input = {}) {
    for (let i = 0; i < Math.ceil(seconds * 120); i++) game.update(1 / 120, input);
  }
  function choose(game,id) {
    assert(game.state.story?.choices.some(c=>c.id===id && !c.disabled), `story choice ${id} unavailable in ${game.state.story?.id}`);
    assert(game.chooseStory(id), `story choice ${id} was ignored`);
  }
  function press(game) { game.update(1/120,{interact:true,use:true}); game.update(1/120,{}); }
  function land(game, target = PADS[0].x) {
    game.start(); choose(game,'begin');
    const effects={peakDust:0,beaconBoost:false,minBank:0,maxBank:0,cues:new Set()};
    for (let i = 0; i < 12000 && game.state.phase === 'descent'; i++) {
      const ship = game.state.ship, gate = APPROACH_GATES[game.state.flight.gateIndex];
      const waypoint = gate || {x:target,y:WORLD.groundY};
      const direction = waypoint.x - ship.x - ship.vx * .85;
      game.update(1 / 120, {left: direction < -9, right: direction > 9,
        thrust: !!gate && (ship.y > gate.y || (ship.y > gate.y - 28 && ship.vy > 8))});
      const opening=game.state.opening;
      if(opening){effects.peakDust=Math.max(effects.peakDust,opening.dust);effects.beaconBoost||=opening.beaconBoost;effects.minBank=Math.min(effects.minBank,opening.bank);effects.maxBank=Math.max(effects.maxBank,opening.bank);if(opening.cue)effects.cues.add(opening.cue.id);}
    }
    assert(game.state.phase === 'surface', 'descent did not reach surface');
    assert(game.state.flight.gatesPassed === APPROACH_GATES.length, 'approach route was skipped');
    assert(game.state.flight.elapsed >= 30 && game.state.flight.elapsed <= 42, 'normal piloting missed its 30–42 second target');
    assert(game.state.story?.speaker === 'Jack · Engineer' && game.state.crewVisible, 'Jack and the crew were absent at touchdown');
    choose(game,'continue');
    return effects;
  }
  function walkTo(game, target, tolerance = 10, expectedPhase = null) {
    for (let i = 0; i < 6000; i++) {
      if(expectedPhase&&game.state.phase===expectedPhase)return;
      const p = game.state.player, dx = target.x - p.x, dy = target.y - p.y;
      if (Math.hypot(dx,dy) < tolerance) { game.update(1/120, {});if(expectedPhase)assert(game.state.phase===expectedPhase,'completed doorway required an extra use press');return; }
      game.update(1/120, {left: dx < -4, right: dx > 4, up: dy < -4, down: dy > 4});
    }
    throw new Error(`route blocked toward ${target.x},${target.y} from ${game.state.player.x},${game.state.player.y}`);
  }
  function opening(game, pad = PADS[0]) {
    land(game, pad.x);
    walkTo(game, game.state.batteryItem); game.interact();
    assert(game.state.player.carrying === 'battery', 'battery was not picked up');
    // Southern route goes around both surface cargo obstacles.
    walkTo(game, {x:280,y:420});walkTo(game, {x:760,y:420}); walkTo(game, OBJECTS.socket); game.interact();solveStationInputs(game,{dt:1/120});
    assert(game.state.tasks.batteryDelivered, 'battery was not installed');
    walkTo(game, OBJECTS.airlock,10,'interior');
    assert(game.state.phase === 'interior', 'airlock did not open'); choose(game,'continue');
    walkTo(game, OBJECTS.spare); game.interact();
    walkTo(game, {x:490,y:385}); walkTo(game, {x:490,y:210}); game.interact();
    assert(game.state.power === 'air', 'power was not routed');
    walkTo(game, {x:550,y:350}); walkTo(game, OBJECTS.airUnit); press(game);solveStationInputs(game,{dt:1/120});
    tick(game, 14);
    assert(game.state.phase === 'handover', 'opening did not reach physical handover'); choose(game,'continue');
  }
  test('title state and both flight and top-down geometry are available', () => {
    const s = new Game().state;
    assert(s.phase === 'title' && s.camera.y === -90, 'title/flight framing wrong');
    assert(WORLD.groundY > 0 && TOPDOWN.surfaceObstacles.length === 2 && OBJECTS.exit, 'geometry missing');
  });
  test('both controlled beacon routes land at their chosen pad and preserve arrival history', () => {
    const near = new Game(), far = new Game(); land(near); land(far, PADS[1].x);
    assert(Math.abs(near.state.ship.x-PADS[0].x) < PADS[0].w/2, 'backup pad missed');
    assert(Math.abs(far.state.ship.x-PADS[1].x) < PADS[1].w/2, 'habitat pad missed');
    assert(near.state.ship.fuel > 0 && far.state.ship.fuel > 0, 'normal flight exhausted fuel');
    assert(Math.abs(near.state.player.x-150)<8 && Math.abs(far.state.player.x-600)<8, 'landing distance not mapped');
    assert(near.state.mission.flags.depotLanding && far.state.mission.flags.habitatLanding,'landing consequences missing');
    assert(near.state.camera.x === 0 && near.state.camera.y === 0, 'on-foot camera did not reset');
  });
  test('opening effects respond to controls and progress through the physical approach',()=>{
    const game=new Game(),effects=land(game);
    assert(game.state.opening?.beat==='landed','opening presentation did not reach the landed beat');
    assert(effects.peakDust>0&&effects.beaconBoost,'dust did not produce brighter beacons');
    assert(effects.minBank<0&&effects.maxBank>0,'ship banking did not follow both steering directions');
    assert(effects.cues.size>0,'approach crew callouts were absent');
  });
  test('zero fuel lands safely and retry retains landing checkpoint', () => {
    const game = new Game(); game.start(); choose(game,'begin'); game.state.ship.fuel = 0; tick(game,100);
    assert(game.state.phase === 'surface', 'empty fuel stranded player');
    assert(game.state.flight.assisted && game.state.flight.gatesPassed === APPROACH_GATES.length, 'reserve assistance skipped the corridor');
    choose(game,'continue'); const x=game.state.player.x; tick(game,1,{right:true}); game.retry(); choose(game,'continue');
    assert(game.state.phase === 'surface' && game.state.player.x === x, 'landing checkpoint lost');
  });
  test('pause freezes every simulation field', () => {
    const game=new Game(); game.start(); choose(game,'begin'); game.togglePause(); const before=JSON.stringify(game.state);
    tick(game,3,{right:true,up:true,thrust:true,use:true});
    assert(JSON.stringify(game.state)===before,'pause advanced simulation');
  });
  test('descent retry restores fuel and background frames cannot skip play', () => {
    const game=new Game(); game.start(); choose(game,'begin'); tick(game,1,{right:true,thrust:true}); game.retry(); choose(game,'begin');
    assert(game.state.ship.x===1120 && game.state.ship.fuel===100,'descent retry failed');
    game.update(100,{}); assert(game.state.phaseTime<=.051,'long frame skipped play');
  });
  test('four-way movement has normalized diagonal speed and no foot gravity or jump', () => {
    const straight=new Game(), diagonal=new Game(); land(straight); land(diagonal);
    tick(straight,.5,{right:true}); tick(diagonal,.5,{right:true,up:true});
    const a=straight.state.player,b=diagonal.state.player;
    assert(Math.abs((a.x-150)-Math.hypot(b.x-150,b.y-400))<.01,'diagonal speed was faster');
    assert(b.y<400 && b.facingY===-1,'upward movement missing');
    const y=a.y; tick(straight,.3,{jump:true});
    assert(a.y===y && a.grounded,'Space changed top-down altitude');
  });
  test('top-down collision blocks cargo and walking around it succeeds', () => {
    const game=new Game(); land(game);
    walkTo(game,{x:300,y:350}); tick(game,2,{right:true});
    assert(game.state.player.x<=338.01,'walked through cargo');
    walkTo(game,{x:320,y:420}); walkTo(game,{x:470,y:420});
    assert(game.state.player.x>440,'could not walk around cargo');
  });
  test('proximity is two-dimensional and unpowered airlock stays shut', () => {
    const game=new Game(); land(game); Object.assign(game.state.player,{x:800,y:265}); game.interact();
    assert(game.state.phase==='surface','unpowered airlock opened');
    Object.assign(game.state.player,{x:game.state.batteryItem.x,y:170}); game.interact();
    assert(!game.state.player.carrying,'battery picked up from another row');
  });
  test('an unsolved filter freezes the room, ignores idle/use, and Retry retains its fitted part without granting repair', () => {
    const game=new Game(); land(game);
    const p=game.state.player;
    // Focused fixtures position the actor; the full mission test walks every route.
    Object.assign(p,game.state.batteryItem); press(game);
    Object.assign(p,OBJECTS.socket); press(game);solveStationInputs(game,{dt:1/120});Object.assign(p,OBJECTS.airlock); press(game); choose(game,'continue');
    Object.assign(p,OBJECTS.spare); press(game); Object.assign(p,OBJECTS.airUnit); press(game);
    assert(game.state.stationChallenge?.kind==='filter'&&!game.state.tasks.airFixed,'fitting the part must open alignment work');
    const x=game.state.player.x,air=game.state.air;tick(game,1,{interact:true,use:true});tick(game,1,{left:true});
    assert(!game.state.tasks.airFixed&&game.state.repairProgress===0,'idle or repeated use bypassed physical filter alignment');
    assert(game.state.player.x===x&&game.state.air===air,'station work did not freeze the room');
    game.retry();
    assert(game.state.spareItem.installed && game.state.tasks.spareCollected,'retry lost fitted spare');
    assert(game.state.repairProgress===0&&!game.state.tasks.airFixed&&!game.state.stationChallenge,'checkpoint granted unfinished work');
  });
  test('repair needs routed power and does not falsely finish the whole mission', () => {
    const game=new Game(); opening(game);
    assert(game.state.tasks.airFixed && game.state.air===100,'air was not restored');
    assert(game.state.phase!=='complete' && game.state.crewVisible,'opening falsely completed mission');
    game.finishLeak(); assert(game.state.phase==='handover','finishLeak bypassed Stage 5');
  });
  test('a repaired air unit waits for the physical power switch', () => {
    const game=new Game(); land(game); const p=game.state.player;
    Object.assign(p,game.state.batteryItem); press(game);
    Object.assign(p,OBJECTS.socket); press(game);solveStationInputs(game,{dt:1/120});Object.assign(p,OBJECTS.airlock); press(game); choose(game,'continue');
    Object.assign(p,OBJECTS.spare); press(game); Object.assign(p,OBJECTS.airUnit); press(game);solveStationInputs(game,{dt:1/120});
    tick(game,7);
    assert(game.state.tasks.airFixed && game.state.power==='lights','automatic repair setup failed');
    assert(game.state.phase==='interior' && game.state.air===26,'air restored without power');
    Object.assign(p,OBJECTS.powerSwitch); press(game); tick(game,10);
    assert(game.state.phase==='handover','physical routing did not restore air');
  });
  test('both pad routes reach greenhouse, story freezes play and exit needs proximity', () => {
    for (const pad of PADS) {
      const game=new Game(); opening(game,pad);
      const start=game.state.player.x; tick(game,.2,{left:true});
      assert(game.state.player.x<start,'handover locked player movement');
      press(game); assert(game.state.phase==='handover','exit worked from far away');
      walkTo(game,OBJECTS.exit,10,'greenhouse');
      assert(game.state.phase==='greenhouse' && game.state.story?.id==='greenhouse:intro','greenhouse handover failed');
      const snapshot=JSON.stringify(game.state); tick(game,5,{right:true,interact:true,use:true});
      assert(JSON.stringify(game.state)===snapshot,'reading story advanced resources or actor');
      choose(game,'begin'); tick(game,.1,{right:true});
      assert(game.state.chapter.view.phase==='inspection','briefing did not start inspection');
      assert(game.state.chapter.view.drone.x>500,'member drone controls unavailable');
    }
  });
  return {passed:results.filter(r=>r.pass).length,total:results.length,results};
}
