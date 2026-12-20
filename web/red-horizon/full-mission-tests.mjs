import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, PADS, APPROACH_GATES, WORLD, OBJECTS } from './engine.js';
import { ROOM_OBJECTS, enterChapter } from './campaign.js';
import { GREENHOUSE_CONFIG } from './greenhouse.js';
import { SOLAR_CONFIG } from './solar.js';
import { LEAK_OBJECTS, inspectionSites, repairDemo, operateDemo, dismissDiscovery } from './stage5-challenge.js';
import { ICE_OBJECTS, ICE_LIMITS } from './members/ice/ice.js';
import { EXPLORE_OBJECTS } from './members/stage8/campaign/explore.js';
import { RETURN_OBJECTS } from './members/stage8/campaign/final.js';
import {DRILL_UI} from './members/ice/pocket-driller.js';
import {drawDrill} from './members/ice/pocket-driller-draw.js';
import {RADIATION_OBJECTS} from './radiation.js';
import {pipeRoute,harvestRoute,solveStationInputs,solarConnectorPlan} from '../../tools/mission_qa_routes.mjs';
import {difficultyRules,chapterSeed,missionStars} from './difficulty.js';
import {HOMECOMING_GATES,HOMECOMING_OBJECTS,HOMECOMING_LAB_UI} from './homecoming.js';

const DT = 1 / 60;
const decisionEvents=new Set(['narrative:circuit-evidence','narrative:plant-comparison','narrative:return-plan']);
function step(game, input = {}) { game.update(DT, input); }
function tick(game, seconds, input = {}) { for (let i = 0; i < Math.ceil(seconds / DT); i++) step(game, input); }
function press(game) { step(game, { interact: true, use: true }); step(game); }
function solveStation(game,kind){
  assert.equal(game.state.stationChallenge?.kind,kind,'The crew action must open its physical station task');
  const world=()=>JSON.stringify({time:game.state.time,phaseTime:game.state.phaseTime,phase:game.state.phase,player:game.state.player,resources:game.state.mission.resources,air:game.state.air,leak:game.state.leak,chapterResources:game.state.chapter?.resources});
  const before=world();tick(game,1);assert.equal(game.state.stationChallenge.completed,false,'Idle time cannot complete a physical task');assert.equal(world(),before,'Station work freezes the room and its supplies');
  const solved=solveStationInputs(game,{dt:DT,beforeApply:()=>assert.equal(world(),before,'Task costs apply after, not before, the completed frame')});step(game);return solved;
}
function choose(game, id) {
  assert.ok(game.state.story, `Missing story for ${id} in ${game.state.phase}`);
  if(game.state.story.id!=='comms:archive'&&!decisionEvents.has(game.state.story.id))assert.deepEqual(game.state.story.choices.filter(choice=>!choice.disabled).map(choice=>choice.id),[id],`Expected one next crew action in ${game.state.story.id}`);
  assert.ok(game.state.story.choices.some(choice => choice.id === id && !choice.disabled), `${id} unavailable in ${game.state.story.id}`);
  assert.equal(game.chooseStory(id), true);
  step(game);
}
function evidenceDecision(game,event,wrong,correct){
  assert.equal(game.state.story?.id,event);
  assert.deepEqual(new Set(game.state.story.choices.filter(choice=>!choice.disabled).map(choice=>choice.id)),new Set([wrong,correct]));
  const text=game.state.story.text,resources=structuredClone(game.state.mission.resources);
  choose(game,wrong);assert.equal(game.state.story?.id,event);assert.notEqual(game.state.story.text,text,'Wrong explanations need causal feedback');assert.deepEqual(game.state.mission.resources,resources,'Learning from a wrong explanation cannot spend supplies');
  const reading=JSON.stringify(game.state);tick(game,10,{right:true,interact:true,use:true});assert.equal(JSON.stringify(game.state),reading,'Reading decision feedback must freeze the world');
  choose(game,correct);
}
function waitFor(game, predicate, label, maximumSeconds = 90) {
  for (let i = 0; i < maximumSeconds / DT; i++) {
    if (predicate()) return;
    assert.equal(game.state.story, null, `${label} blocked by unread story ${game.state.story?.id}`);
    step(game);
  }
  const chapter=game.state.chapter;
  assert.fail(`Timed out: ${label}, phase ${game.state.phase}, chapter ${JSON.stringify({phase:chapter?.phase,resources:chapter?.resources,activeTask:chapter?.activeTask,ready:chapter?.ready,checkpoint:chapter?.checkpoint})}`);
}
function walk(game, target, tolerance = 7, expectedPhase = null) {
  const fromPhase=game.state.phase;
  for (let i = 0; i < 3600; i++) {
    if(expectedPhase&&game.state.phase===expectedPhase)return;
    assert.equal(game.state.phase,fromPhase,'Walking changed chapter before the expected doorway');
    assert.equal(game.state.story, null, `Walking blocked by story ${game.state.story?.id}`);
    const player = game.state.player, dx = target.x - player.x, dy = target.y - player.y;
    if (Math.hypot(dx, dy) <= tolerance) { step(game);if(expectedPhase)assert.equal(game.state.phase,expectedPhase,'Completed doorway must open by walking, without E');return; }
    step(game, { left: dx < -3, right: dx > 3, up: dy < -3, down: dy > 3 });
  }
  assert.fail(`Walk blocked: ${game.state.phase}, ${game.state.player.x},${game.state.player.y} -> ${target.x},${target.y}`);
}
const leave=(game,target,nextPhase)=>walk(game,target,7,nextPhase);
function land(game, target = PADS[0].x) {
  game.start(); choose(game, 'begin');
  for (let i = 0; i < 6000 && game.state.phase === 'descent'; i++) {
    const ship = game.state.ship, gate = APPROACH_GATES[game.state.flight.gateIndex];
    const waypoint = gate || {x:target,y:WORLD.groundY}, direction = waypoint.x - ship.x - ship.vx * .85;
    step(game, { left: direction < -9, right: direction > 9,
      thrust: !!gate && (ship.y > gate.y || (ship.y > gate.y - 28 && ship.vy > 8)) });
  }
  assert.equal(game.state.phase, 'surface');
  assert.equal(game.state.flight.gatesPassed,APPROACH_GATES.length);
  assert.equal(game.state.flight.assisted,false,'A normally flown course should not require reserve recovery');
  assert.ok(game.state.flight.elapsed>=30&&game.state.flight.elapsed<=42);
  assert.equal(game.state.story.speaker,'Jack · Engineer');
  assert.equal(game.state.crewVisible,true);
  choose(game, 'continue');
}
function opening(game) {
  land(game);
  walk(game,{x:280,y:420});const restarts=game.state.mission.routeRestarts?.surface||0;
  walk(game,{x:280,y:340});tick(game,.35);assert.equal(game.state.routeChallenge.warning,true,'A short drift needs a warning before any reset');assert.equal(game.state.mission.routeRestarts?.surface||0,restarts);
  walk(game,{x:280,y:420});tick(game,1);assert.equal(game.state.routeChallenge.outsideTime,0);assert.equal(game.state.routeChallenge.warning,false);assert.equal(game.state.mission.routeRestarts?.surface||0,restarts,'Returning to the marked lane must avoid a section reset');
  walk(game, game.state.batteryItem); press(game);
  assert.equal(game.state.player.carrying, 'battery');
  walk(game, {x:280,y:420});walk(game, { x: 760, y: 420 }); walk(game, OBJECTS.socket); press(game);
  assert.equal(game.state.tasks.batteryDelivered,false,'A use press cannot connect the battery leads');solveStation(game,'cables');
  assert.equal(game.state.tasks.batteryDelivered, true);
  leave(game, OBJECTS.airlock,'interior');choose(game, 'continue');
  walk(game, OBJECTS.spare); press(game);
  walk(game, { x: 490, y: 385 }); walk(game, OBJECTS.powerSwitch); press(game);
  walk(game, { x: 550, y: 350 }); walk(game, OBJECTS.airUnit); press(game);solveStation(game,'filter');
  waitFor(game, () => game.state.phase === 'handover', 'fitted filter and powered air recovery');
  choose(game, 'continue');leave(game, OBJECTS.exit,'greenhouse');
  assert.equal(game.state.phase, 'greenhouse');
}
function fly(game, target) {
  for (let i = 0; i < 3600; i++) {
    const view = game.state.chapter.view;
    assert.equal(view.phase, 'inspection');
    const dx = target.x - view.drone.x, dy = target.y - view.drone.y;
    if (Math.hypot(dx, dy) < 15) { step(game); return; }
    step(game, { left: dx < -4, right: dx > 4, up: dy < -4, down: dy > 4 });
  }
  assert.fail('Drone route blocked');
}
function greenhouse(game, repairAll = true) {
  choose(game, 'begin');
  for (const site of GREENHOUSE_CONFIG.damage) { fly(game, site); press(game); }
  assert.equal(game.state.chapter.view.foundCount, 4);
  assert.equal(game.state.chapter.view.phase, 'repair');
  choose(game, 'diagnose');
  let repairJobs=0;
  if(repairAll)while(game.state.story?.choices.some(choice=>choice.id.startsWith('repair:'))){
    const repair=game.state.story.choices.find(choice=>choice.id.startsWith('repair:'));
    choose(game,repair.id);solveStation(game,'seal');repairJobs++;
  }
  if(repairAll){assert.equal(repairJobs,1,'One crew repair job handles every affordable known gap');assert.equal(game.state.chapter.view.repairedCount,4);}
  choose(game, 'finish'); choose(game, 'accept');
  assert.equal(game.state.phase, 'circuit');
  assert.equal(game.state.mission.flags.greenhouseDamaged, !repairAll);
}
function circuit(game,{retryLearning=false}={}) {
  choose(game, 'begin');
  walk(game, ROOM_OBJECTS.right); press(game);
  assert.equal(game.state.chapter.sent, false, 'diagnosis requires both clues');
  for (const object of [ROOM_OBJECTS.left, ROOM_OBJECTS.middle]) { walk(game, object); press(game); choose(game, 'continue'); }
  walk(game, ROOM_OBJECTS.right); press(game);evidenceDecision(game,'narrative:circuit-evidence','clean-glass','trace-inverter');
  if(retryLearning){
    const before=structuredClone(game.state.mission.resources),learned=structuredClone(game.state.mission.narrative.decisions['circuit-evidence']);
    game.retry();choose(game,'begin');assert.deepEqual(game.state.mission.resources,before);assert.deepEqual(game.state.mission.narrative.decisions['circuit-evidence'],learned);
    for(const object of [ROOM_OBJECTS.left,ROOM_OBJECTS.middle]){walk(game,object);press(game);choose(game,'continue');}
    walk(game,ROOM_OBJECTS.right);press(game);assert.equal(game.state.story.id,'circuit:plan','Retry must use learned evidence without charging another answer');
  }
  choose(game, 'confirm');
  const before = structuredClone(game.state.mission.resources);
  tick(game, 13);
  assert.equal(game.state.chapter.replyReady, true);
  assert.deepEqual(game.state.mission.resources, before, 'waiting for light-speed-limited reply cannot spend supplies');
  press(game); choose(game, 'replace');solveStation(game,'inverter');
  assert.equal(game.state.mission.resources.spareParts, before.spareParts - 1);
  assert.equal(game.state.mission.resources.power, before.power - 3);
  leave(game, ROOM_OBJECTS.exit,'leak');
  assert.equal(game.state.phase, 'leak');
}
function leak(game) {
  choose(game, 'begin');
  const water = game.state.mission.resources.water;
  const sites=inspectionSites(),site=sites[game.state.leak.caseId];
  const readFact=id=>{
    assert.equal(game.state.leak.activeDiscovery,id,'Each earned fact must await Continue');
    const frozen=JSON.stringify(game.state);tick(game,45,{right:true,interact:true,use:true});
    assert.equal(JSON.stringify(game.state),frozen,'NASA reading has no timeout and freezes the complete mission');
    assert.equal(dismissDiscovery(game.state.leak),true);step(game);
    assert.ok(game.state.leak.readDiscoveries.includes(id));
  };
  for(const point of sites){walk(game,point);press(game);}
  assert.deepEqual(game.state.leak.inspected,[true,true,true]);assert.equal(game.state.leak.diagnosed,true);
  walk(game, LEAK_OBJECTS.patchkit); press(game);
  assert.equal(game.state.leak.patchCarried,true);
  walk(game,site);press(game);assert.equal(game.state.leak.repairOpen,true);
  const patchFrozen=JSON.stringify(game.state.leak);tick(game,1);assert.equal(JSON.stringify(game.state.leak),patchFrozen,'Waiting cannot align the patch');
  repairDemo(game.state.leak,{moveX:-28,moveY:18,confirm:true});step(game);
  assert.equal(game.state.leak.patchAligned,true);
  for(const tab of [0,1,2])repairDemo(game.state.leak,{tab});
  repairDemo(game.state.leak,{confirm:true});step(game);
  assert.equal(game.state.leak.leakSealed,true);assert.equal(game.state.leak.pressureVerified,false,'Fitting a patch is not a verified seal');
  press(game);tick(game,3.8);assert.equal(game.state.leak.pressureVerified,false,'Pressure must hold for four seconds');
  waitFor(game,()=>game.state.leak.pressureVerified,'four-second pressure test',1);readFact('seal');
  walk(game, LEAK_OBJECTS.pressureStation);press(game);readFact('pressure');
  assert.equal(game.state.leak.pressureRestored,true);assert.ok(game.state.leak.oxygen<76,'Mixed air reserve cannot replace oxygen generation');
  walk(game, LEAK_OBJECTS.oxygen);press(game);assert.equal(game.state.leak.task,'oxygen');
  const idle=structuredClone(game.state.leak);tick(game,1);
  assert.equal(game.state.leak.oxygen,idle.oxygen,'Waiting cannot make oxygen');assert.equal(game.state.leak.water,idle.water);
  operateDemo(game.state.leak,{water:true});operateDemo(game.state.leak,{route:true});
  let batches=0;
  while(!game.state.leak.oxygenRestored){
    waitFor(game,()=>game.state.leak.cellNeedle>=.4&&game.state.leak.cellNeedle<=.6,'green electrolysis meter',5);
    const before=structuredClone(game.state.leak);operateDemo(game.state.leak,{pulse:true});step(game);batches++;
    assert.equal(game.state.leak.oxygen,before.oxygen+12);assert.equal(game.state.leak.water,before.water-3);assert.equal(game.state.leak.battery,before.battery-4);
    assert.equal(game.state.leak.lastSound,'oxygen-batch');assert.ok(batches<=4,'A good campaign route must fit its finite oxygen budget');
  }
  assert.equal(batches,3,'The carried cabin reserve needs three manually split batches');readFact('oxygen');
  assert.ok(game.state.mission.resources.water<water,'Electrolysis spends the carried water supply');
  walk(game, LEAK_OBJECTS.heater);press(game);assert.equal(game.state.leak.insulationFixed,false,'An E edge cannot secure the MLI wrap');
  tick(game,1.6,{use:true});assert.equal(game.state.leak.insulationFixed,true);readFact('insulation');
  press(game);assert.equal(game.state.leak.task,'heat');
  operateDemo(game.state.leak,{sensor:true});operateDemo(game.state.leak,{power:2});
  waitFor(game,()=>game.state.leak.temperature>=68,'BOOST heater',8);operateDemo(game.state.leak,{power:1});
  waitFor(game,()=>game.state.leak.temperature>=76,'LOW heater in green',3);operateDemo(game.state.leak,{lock:true});step(game);
  assert.equal(game.state.leak.heatRestored,true);assert.equal(game.state.leak.lastSound,'heat-ready');readFact('heat');
  assert.equal(game.state.leak.allStable,true);assert.equal(game.state.leak.readDiscoveries.length,5);
  assert.equal(game.state.mission.discoveries.filter(card=>card.id.startsWith('leak-')).length,5);
  leave(game, LEAK_OBJECTS.exit,'solar');assert.equal(game.state.phase,'solar');
}

function gridWalk(game, target) {
  for (let i = 0; i < 1200; i++) {
    const view = game.state.chapter.view, dx = target.x - view.position.x, dy = target.y - view.position.y;
    if (!dx && !dy) { step(game); return; }
    assert.equal(view.phase, 'active', `Solar walk interrupted: ${view.phase}`);
    assert.equal(game.state.story, null);
    step(game, { left: dx < 0, right: dx > 0, up: !dx && dy < 0, down: !dx && dy > 0 });
  }
  assert.fail(`Solar route blocked toward ${target.x},${target.y}`);
}
function droneSurvey(game,count){
  const chapter=game.state.chapter;assert.equal(chapter.phase,'surveying');assert.equal(chapter.needsDroneControls,true);assert.equal(chapter.landmarks.length,count);
  const battery=chapter.resources.battery,actor=JSON.stringify(game.state.player),scans=chapter.landmarks.filter(point=>point.scanned).length;tick(game,1);
  assert.equal(chapter.resources.battery,battery,'Idle time cannot spend a survey budget');assert.equal(chapter.landmarks.filter(point=>point.scanned).length,scans,'Idle time cannot scan a landmark');assert.equal(JSON.stringify(game.state.player),actor,'The astronaut stays at the survey console');
  for(const point of chapter.landmarks){
    if(point.scanned)continue;
    step(game,{pointer:{x:point.x,y:point.y,pressed:true}});step(game);
    waitFor(game,()=>point.scanned,'physical drone arrival and scan',15);
    assert.ok(Math.hypot(chapter.drone.x-point.x,chapter.drone.y-point.y)<=36,'The drone must actually reach its scan radius');
  }
  assert.equal(chapter.phase,'sampling');assert.equal(chapter.needsDroneControls,false);
}
function solar(game) {
  choose(game, 'begin');
  const before = structuredClone(game.state.mission.resources);
  for (const id of ['clue:dust', 'clue:output', 'diagnose', 'all-clear','start']) choose(game, id);
  assert.equal(game.state.chapter.flags.solarEvaAllClear,true);
  assert.equal(game.state.mission.resources.oxygen, before.oxygen - SOLAR_CONFIG.effects.departureCost.oxygen);
  assert.equal(game.state.mission.resources.battery, before.battery - SOLAR_CONFIG.effects.departureCost.battery);
  const route = [[1,2],[1,1],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[3,1],[2,1],[2,2],[3,2],[4,2],[5,2],[6,2],[5,3]];
  const repairConnector=()=>{
    press(game);const chapter=game.state.chapter,repair=chapter.view.repair;assert.equal(repair?.kind,'plug','An isolated connector must open its loose physical plug');
    const supplies=structuredClone(chapter.resources),air=chapter.suitOxygen,count=chapter.view.repairedCount;tick(game,2);assert.deepEqual(chapter.resources,supplies);assert.equal(chapter.suitOxygen,air,'Reading the connector board freezes suit air');
    for(const action of solarConnectorPlan(repair)){
      step(game,{pointer:{x:action.x,y:action.y,pressed:true}});assert.deepEqual(chapter.resources,supplies);assert.equal(chapter.suitOxygen,air);
      if(!chapter.view.repair)break;step(game);
    }
    waitFor(game,()=>chapter.view.repair===null,'physical plug arrival in socket',4);assert.equal(chapter.view.repairedCount,count+1);
  };
  for (const [x, y] of route) {
    gridWalk(game, { x, y });
    assert.equal(game.state.chapter.view.tiles.find(tile => tile.x === x && tile.y === y).progress,1,'Walking onto a panel must clear its dust');
    if(game.state.chapter.view.connectors.some(connector=>connector.x===x&&connector.y===y&&!connector.repaired))repairConnector();
  }
  gridWalk(game,{x:4,y:3});repairConnector();assert.equal(game.state.chapter.view.repairedCount,2);assert.equal(game.state.chapter.flags.solarConnectorsRepaired,true);
  gridWalk(game, { x: 1, y: 3 }); gridWalk(game, { x: 1, y: 2 }); gridWalk(game, SOLAR_CONFIG.grid.hatch);
  assert.equal(game.state.chapter.view.outcome, 'success');
  assert.ok(game.state.chapter.solarEfficiency >= 60);
  choose(game, 'accept');
  assert.equal(game.state.phase, 'radiation');
  assert.equal(game.state.mission.flags.powerShortagePending, false);
}
function radiation(game){
  const intro=JSON.stringify(game.state);tick(game,20,{right:true,interact:true,use:true});assert.equal(JSON.stringify(game.state),intro,'Reading the particle-alert briefing must freeze the world');
  choose(game,'begin');
  const supplies=structuredClone(game.state.mission.resources);
  const approach=id=>({x:Math.max(120,Math.min(850,RADIATION_OBJECTS[id].x)),y:Math.max(170,Math.min(450,RADIATION_OBJECTS[id].y))});
  const use=id=>{walk(game,approach(id));press(game);};
  use('exit');assert.equal(game.state.chapter.complete,false,'The hatch cannot bypass local alert precautions');
  use('monitor');assert.equal(game.state.chapter.monitorRead,true);
  use('window');assert.equal(game.state.chapter.shelterChosen,false);assert.match(game.state.chapter.message,/view.*shield|shield.*view/i);
  use('shelter');assert.equal(game.state.chapter.flags.radiationShelterChosen,true);
  const discoveries=structuredClone(game.state.chapter.discoveries);game.retry();step(game);
  assert.equal(game.state.chapter.shelterChosen,true,'Retry must preserve the chosen safe shelter');
  assert.deepEqual(game.state.chapter.discoveries,discoveries,'Retry must preserve inspected science evidence');
  assert.equal(game.state.chapter.headcountConfirmed,false);assert.equal(game.state.chapter.allClearRead,false);
  for(const id of ['mira','nia','ari'])use(id);
  assert.equal(game.state.chapter.crew.every(crew=>crew.called),true);
  use('headcount');assert.equal(game.state.chapter.headcountConfirmed,false,'Crew gathering cannot bypass the ventilation check');
  use('vent');assert.equal(game.state.chapter.ventilationOn,true);assert.equal(game.state.chapter.ventilationChecked,true);
  press(game);assert.equal(game.state.chapter.ventilationOn,true,'Repeated E must keep essential cabin circulation on');
  waitFor(game,()=>game.state.chapter.crew.every(crew=>crew.arrived),'actual crew shelter arrival',15);
  game.togglePause();const frozen=JSON.stringify(game.state);tick(game,10,{right:true,interact:true,use:true});assert.equal(JSON.stringify(game.state),frozen);game.togglePause();
  use('headcount');assert.equal(game.state.chapter.headcountConfirmed,true);
  waitFor(game,()=>game.state.chapter.alertEnded,'shortened local particle alert',12);
  assert.equal(game.state.chapter.allClearRead,false,'Waiting cannot replace reading the local monitor');
  use('exit');assert.equal(game.state.phase,'radiation','Even an ended alert needs an explicit all-clear check');
  use('status');assert.equal(game.state.chapter.allClearRead,true);assert.match(game.state.chapter.message,/Background space radiation remains/);
  assert.equal('dose' in game.state.chapter,false,'Fictional particle alert must not become an astronaut dose meter');
  leave(game,approach('exit'),'ice');assert.equal(game.state.phase,'ice');
  for(const flag of ['radiationShelterChosen','radiationCrewGathered','radiationVentilationKept','radiationAlertResolved','radiationMissionComplete'])assert.equal(game.state.mission.flags[flag],true,flag);
  for(const key of ['power','oxygen','water','food','fuel','crewHealth','battery','spareParts'])assert.equal(game.state.mission.resources[key],supplies[key],`${key} changed during the radiation precaution story`);
}
function ice(game) {
  choose(game, 'begin');
  const before = structuredClone(game.state.mission.resources);
  walk(game, ICE_OBJECTS.drill); press(game);
  assert.equal(game.state.chapter.drillOpen,true);
  const click=(x,y)=>{step(game,{pointer:{x,y,pressed:true}});step(game);};
  const tool=id=>{const b=DRILL_UI[id];click(b.x+b.w/2,b.y+b.h/2);};
  let d=game.state.chapter.driller;
  assert.equal(d.budget,200);assert.equal(d.scansRemaining,1);assert.equal(d.nodes.length,1);
  assert.deepEqual({x:d.nodes[0].x,y:d.nodes[0].y},{x:480,y:166});assert.equal(d.selectedNode,0);
  click(480,285);waitFor(game,()=>game.state.chapter.driller.activeBore===null,'blind pipe');
  assert.equal(d.scans.length,0);assert.ok(d.notes.some(n=>n.kind==='bore'&&n.radius===26),'Traversed bore reveals its 26px ground corridor without scanning');
  const shallowPosition=d.pockets.find(pocket=>pocket.id==='shallow-west');
  const budget=d.budget;tool('scan');click(shallowPosition.x,shallowPosition.y);
  assert.equal(d.scansRemaining,0);const count=d.scans.length;click(840,400);
  assert.equal(d.scans.length,count,'A second scan in the same attempt must be refused');assert.equal(d.budget,budget,'The one scan must be free');
  const notes=d.notes.length;game.retry();d=game.state.chapter.driller;
  assert.equal(d.attempt,2);assert.equal(d.budget,200);assert.equal(d.scansRemaining,1);
  assert.ok(d.notes.length>=notes);assert.equal(d.nodes.length,1);
  const west=d.pockets.find(pocket=>pocket.id==='deep-west');tool('scan');click(west.x,west.y);game.retry();d=game.state.chapter.driller;
  const main=d.pockets.find(pocket=>pocket.id==='deep-mid');assert.equal(d.attempt,3);assert.equal(d.scansRemaining,1);tool('scan');click(main.x,main.y);
  d=game.state.chapter.driller;const shallow=d.pockets.find(p=>p.id==='shallow-west');
  assert.equal(shallow.known,true);tool('rig');
  const drillPath=path=>{for(const point of path){if(d.status==='ready')break;click(point.x,point.y);waitFor(game,()=>d.activeBore===null,'geometry-aware pipe');assert.equal(d.pipes.at(-1).blocked,false);}};
  const shallowRoute=pipeRoute(d.nodes[0],shallow,d.rocks);assert.ok(shallowRoute&&shallowRoute.cost<=d.budget);drillPath(shallowRoute.path);
  waitFor(game,()=>d.collected>=shallow.capacity-.000001,'shallow pocket');
  const banked=d.collected;game.retry();d=game.state.chapter.driller;assert.equal(d.attempt,4);
  assert.equal(d.collected,banked,'Retry keeps banked extraction');
  const route=harvestRoute(d);assert.ok(route&&route.cost<=d.budget,'This surveyed layout must have a finite route under the planning budget');
  tool('rig');drillPath(route.path);
  waitFor(game,()=>game.state.chapter.driller.status==='ready','branched pumping');
  assert.equal(d.message,'VICTORY! Sufficient water has been obtained. Press E to continue.');
  const drawn=[];
  const canvas=new Proxy({fillText(value,x,y){drawn.push({value,x,y,align:this.textAlign});},createLinearGradient(){return {addColorStop(){}};}},{get(target,key){return target[key]??(()=>{});}});
  drawDrill(canvas,d);
  for(const value of ['VICTORY','Sufficient water has been obtained.','CONTINUE · E'])assert.ok(drawn.some(text=>text.value===value&&text.x===480&&text.align==='center'),`${value} must appear centered in the victory card`);
  assert.equal(game.state.chapter.resources.ice,0,'Drilled ice is not credited before accepting the victory card');
  press(game);
  assert.equal(game.state.chapter.drillOpen,false);
  assert.equal(game.state.chapter.resources.ice,7);
  walk(game, ICE_OBJECTS.purifier); press(game);
  waitFor(game, () => game.state.chapter.resources.water >= 7-.000001, 'melt and filter');
  walk(game, ICE_OBJECTS.reserve); press(game);
  assert.equal(game.state.chapter.crewReserve, ICE_LIMITS.crewReserve);
  walk(game, ICE_OBJECTS.oxygen); press(game);
  waitFor(game, () => game.state.chapter.ready, 'return-ship oxygen generation');
  assert.ok(Math.abs(game.state.chapter.resources.oxygen-ICE_LIMITS.oxygenGoal)<1e-8,'Oxygen must meet the unchanged model tolerance');
  assert.equal(game.state.chapter.crewReserve, ICE_LIMITS.crewReserve, 'electrolysis cannot use reserved drinking water');
  assert.ok(game.state.mission.resources.power < before.power);
  leave(game, ICE_OBJECTS.exit,'garden');
  assert.equal(game.state.phase, 'garden');
  assert.equal(game.state.mission.flags.shipSupplied, true);
}
function garden(game) {
  choose(game, 'begin');
  const food = game.state.mission.resources.food;
  walk(game, ROOM_OBJECTS.left); press(game);evidenceDecision(game,'narrative:plant-comparison','bigger-is-better','matched-controls');
  const crop=game.state.mission.resources.water>=6&&game.state.mission.resources.power>=4?'plant':'ration';choose(game,crop);solveStation(game,crop==='plant'?'grow':'meal');
  assert.equal(game.state.mission.resources.food, crop==='plant'?Math.min(100, food + (game.state.mission.flags.greenhouseDamaged?9:20)):food);
  walk(game, ROOM_OBJECTS.middle); press(game);const resources=game.state.mission.resources;choose(game,resources.food>=10&&resources.water>=2?'fresh':resources.food>=5?'packed':'share');solveStation(game,'meal');
  walk(game, ROOM_OBJECTS.right); press(game);solveStation(game,'signal');
  leave(game, ROOM_OBJECTS.exit,'comms');
  assert.equal(game.state.phase, 'comms');
}
function comms(game) {
  choose(game, 'begin');
  walk(game,ROOM_OBJECTS.right);press(game);assert.equal(game.state.story,null,'Reports require the actual relay-camera lock');
  walk(game, ROOM_OBJECTS.left); press(game);
  assert.equal(game.state.chapter.camera,true);assert.equal(game.state.chapter.tuned,false,'Opening the camera cannot instantly aim the dish');solveStation(game,'relay');
  walk(game, ROOM_OBJECTS.right); press(game); choose(game, 'crew');
  assert.equal(game.state.story.id, 'comms:archive');
  const classOrder = { A: 0, B: 1, C: 2, M: 3, X: 4 };
  const rank = choice => classOrder[choice.label[0]] * 1000 + Number(choice.label.slice(1));
  const sorted = [...game.state.story.choices].sort((a, b) => rank(a) - rank(b));
  choose(game, sorted[0].id);
  assert.equal(game.state.chapter.sent, false, 'an incorrect archive label must not send the report');
  assert.equal(game.state.story.id, 'comms:archive', 'a wrong science answer needs a recoverable hint');
  choose(game, sorted.at(-1).id);
  assert.equal(game.state.mission.flags.donkiArchiveRead, true);
  assert.ok(game.state.mission.log.some(entry => entry.recordId === sorted.at(-1).id && entry.archive));
  assert.equal(game.state.chapter.replyReady, false);
  const snapshot = JSON.stringify(game.state.mission.resources);
  tick(game, 16);
  assert.equal(game.state.chapter.replyReady, true);
  assert.equal(JSON.stringify(game.state.mission.resources), snapshot);
  leave(game, ROOM_OBJECTS.exit,'explore');
  assert.equal(game.state.phase, 'explore');
}
function exploration(game) {
  choose(game,'begin');
  walk(game,EXPLORE_OBJECTS.sample);press(game);
  assert.equal(game.state.chapter.flags.sampleCollected,false,'A sample needs a surveyed route first');
  if(game.state.chapter.resources.battery<40){walk(game,EXPLORE_OBJECTS.charge);press(game);waitFor(game,()=>!game.state.chapter.process,'drone recharge');}
  const battery=game.state.chapter.resources.battery;
  walk(game,EXPLORE_OBJECTS.longRoute);press(game);
  droneSurvey(game,5);
  assert.ok(Math.abs(game.state.chapter.resources.battery-(battery-40))<.001);
  const knowledge={discoveries:structuredClone(game.state.mission.discoveries),narrative:structuredClone(game.state.mission.narrative),resources:structuredClone(game.state.mission.resources)},restarts=game.state.mission.routeRestarts?.explore||0;
  walk(game,{x:850,y:180});waitFor(game,()=>(game.state.mission.routeRestarts?.explore||0)===restarts+1,'forced local route reset',8);
  assert.equal(game.state.phase,'explore');assert.equal(game.state.chapter.phase,'sampling');assert.equal(game.state.chapter.flags.sampleCollected,false);
  assert.deepEqual(game.state.mission.discoveries,knowledge.discoveries,'A local section reset cannot erase science knowledge');assert.deepEqual(game.state.mission.narrative,knowledge.narrative);assert.deepEqual(game.state.mission.resources,knowledge.resources,'A local section reset cannot refund spent supplies');
  walk(game,{x:730,y:280});walk(game,EXPLORE_OBJECTS.sample);press(game);solveStation(game,'seal');
  waitFor(game,()=>game.state.chapter.phase==='cleanup','sample seal');
  assert.equal(game.state.chapter.flags.sampleSealed,true);
  const count=game.state.chapter.targets.filter(target=>target.active).length;
  step(game,{pointer:{x:240,y:135,pressed:true}});step(game);
  assert.equal(game.state.chapter.targets.filter(target=>target.active).length,count,'Missed shot cannot erase contamination');
  const target=game.state.chapter.targets.find(item=>item.active);
  step(game,{pointer:{x:target.x,y:target.y,pressed:true}});step(game);
  assert.equal(game.state.chapter.targets.filter(item=>item.active).length,count-1);
  walk(game,{x:730,y:405});walk(game,{x:485,y:405});walk(game,EXPLORE_OBJECTS.cleanup);
  for(let i=0;game.state.chapter.phase==='cleanup';i++){assert.ok(i<100,'E cleanup must make progress');press(game);}
  assert.equal(game.state.chapter.flags.contaminationCleaned,true);
  const resources=structuredClone(game.state.chapter.resources);
  walk(game,{x:485,y:450});leave(game,EXPLORE_OBJECTS.exit,'return');
  assert.equal(game.state.phase,'return');
  for(const key of ['power','oxygen','water','food','fuel','crewHealth','battery','spareParts'])assert.equal(game.state.chapter.resources[key],resources[key]);
}
function homecoming(game){
  assert.equal(game.state.phase,'homecoming');
  const h=game.state.homecoming,supplies=JSON.stringify(game.state.mission.resources);
  assert.equal(h.phase,'reentry');assert.equal(h.completed,false);assert.equal(game.finishHomecoming(),false,'Credits cannot finish before recovery and lab work');
  for(let i=0;h.phase==='reentry';i++){
    assert.ok(i<1200,'Return corridor must remain physically reachable');
    const target=HOMECOMING_GATES[h.gateIndex]||{x:300},dx=target.x-h.capsule.x;
    step(game,{left:dx<-5,right:dx>5});
  }
  assert.equal(h.gateIndex,HOMECOMING_GATES.length);assert.equal(h.parachute,true);
  waitFor(game,()=>h.phase==='recovery','capsule splashdown',5);press(game);assert.equal(h.capsuleHatchOpen,true);
  const walkHome=(target,phase=h.phase)=>{
    for(let i=0;i<1800;i++){
      if(h.phase!==phase)return;
      const dx=target.x-h.actor.x,dy=target.y-h.actor.y;if(Math.hypot(dx,dy)<6)return;
      step(game,{left:dx<-3,right:dx>3,up:dy<-3,down:dy>3});
    }
    assert.fail('Homecoming walk blocked toward '+JSON.stringify(target));
  };
  walkHome(HOMECOMING_OBJECTS.rescueHatch);press(game);assert.equal(h.rescueReady,true);
  waitFor(game,()=>h.phase==='celebration','actual crew rescue',12);
  assert.equal(game.state.mission.flags.returnedToEarth,true,'Earth return is earned by actual crew recovery');
  assert.ok(h.crew.every(person=>person.exited&&person.recovered),'Every visible crew member must leave the capsule and reach rescue');
  assert.deepEqual(h.crew.map(person=>person.name),['Jack','Emma','Chloe','Noah']);
  walkHome(HOMECOMING_OBJECTS.celebrationMarker);
  assert.equal(h.phase,'lab-intro');waitFor(game,()=>h.phase==='lab','days-later lab',3);
  assert.equal(h.labFindings.length,3);assert.ok(h.labFindings.every(finding=>finding.integrity==='protected'&&finding.sourceRefs.length&&/fictional/i.test(finding.context)));
  for(const [index,station]of HOMECOMING_OBJECTS.instruments.entries()){
    walkHome({x:station.x,y:330});press(game);assert.equal(h.activeInstrument?.index,index);
    const done=[...h.labDone];press(game);assert.deepEqual(h.labDone,done,'An unaligned capture cannot invent a finding');
    const rail=HOMECOMING_LAB_UI.rail,x=rail.left+(rail.right-rail.left)*h.activeInstrument.target;
    step(game,{pointer:{x,y:360,pressed:true}});step(game);press(game);
    assert.ok(h.labDone.includes(index));assert.equal(h.labResult.id,h.labFindings[index].id);assert.ok(h.labResult.text.length>20);
  }
  assert.equal(new Set(h.labDone).size,3);walkHome(HOMECOMING_OBJECTS.labExit);assert.equal(h.phase,'credits');
  assert.equal(game.state.phase,'homecoming');assert.equal(h.completed,false,'The result screen waits for rolling credits');
  assert.equal(JSON.stringify(game.state.mission.resources),supplies,'Recovery and qualitative analysis cannot manufacture supplies or rewards');
  assert.equal(game.finishHomecoming(),true);assert.equal(h.completed,true);assert.equal(game.state.phase,'complete');
}
function earthReturn(game) {
  choose(game,'begin');
  walk(game,RETURN_OBJECTS.lander);press(game);
  assert.equal(game.state.chapter.phase,'preflight');
  assert.equal(Boolean(game.state.chapter.flags.returnLaunched),false);
  for(const [object,ready]of [[RETURN_OBJECTS.weather,'weather'],[RETURN_OBJECTS.supplies,'supplies'],[RETURN_OBJECTS.crew,'crew']]){
    walk(game,object);press(game);
    if(ready==='weather'){
      evidenceDecision(game,'narrative:return-plan','engines-first','crew-checklist');
      assert.equal(game.state.chapter.readiness.weather,false,'A correct plan cannot grant actual weather clearance');
      assert.ok(!game.state.chapter.process,'A correct plan cannot start an unrequested physical task');press(game);
    }
    if(ready==='crew'){solveStation(game,'filter');assert.equal(game.state.chapter.harnessChecked,true);}
    waitFor(game,()=>game.state.chapter.readiness[ready],`return ${ready}`);
  }
  const cache=structuredClone(game.state.chapter.reserveSupplies);
  walk(game,RETURN_OBJECTS.supplies);press(game);
  assert.deepEqual(game.state.chapter.reserveSupplies,cache,'Rechecking supply station cannot farm the finite cache');
  walk(game,RETURN_OBJECTS.lander);
  const before=structuredClone(game.state.chapter.resources),requirements=structuredClone(game.state.chapter.requirements);
  press(game);
  assert.equal(game.state.chapter.phase,'departing');
  for(const[key,amount]of Object.entries(requirements))assert.ok(Math.abs(game.state.chapter.resources[key]-(before[key]-amount))<.001);
  const paid=JSON.stringify(game.state.chapter.resources);press(game);tick(game,4);
  assert.equal(JSON.stringify(game.state.chapter.resources),paid,'A repeated E cannot spend launch resources twice');
  assert.notEqual(game.state.phase,'complete');
  waitFor(game,()=>game.state.phase==='homecoming','Earth approach');
  assert.equal(game.state.chapter.phase,'arrived');
  assert.equal(game.state.mission.flags.returnedToEarth,false,'Re-entry alone cannot count as crew recovery');
  assert.equal(game.state.chapter.complete,true);
  assert.ok(game.state.chapter.endingSummary);
  assert.equal(JSON.stringify(game.state.chapter.resources),paid);
  homecoming(game);
}

for(const difficulty of ['normal','hard','extreme'])test(`input-driven ${difficulty} complete campaign follows crew story, preserves supplies and science, and reaches Earth`, () => {
  const game = new Game({difficulty,seed:7});
  opening(game);
  const paused = JSON.stringify(game.state); tick(game, 20, { right: true, interact: true, use: true });
  assert.equal(JSON.stringify(game.state), paused, 'reading the crew story must freeze all state');
  greenhouse(game); circuit(game); leak(game); solar(game);radiation(game);ice(game); garden(game); comms(game);
  assert.deepEqual(game.state.mission.history.slice(0, 9), ['greenhouse', 'circuit', 'leak', 'solar','radiation', 'ice', 'garden', 'comms', 'explore']);
  for (const key of ['habitatSafe', 'inverterFixed', 'shipSupplied', 'healthRecorded', 'reportReceived']) assert.equal(game.state.mission.flags[key], true, `${key} did not survive chapter handoff`);
  for (const value of Object.values(game.state.mission.resources)) assert.ok(Number.isFinite(value) && value >= 0, 'resource became invalid');
  exploration(game);earthReturn(game);
  for(const flag of ['sampleSealed','contaminationCleaned','explorationComplete','returnWeatherCleared','returnCrewServiced','returnedToEarth'])assert.equal(game.state.mission.flags[flag],true,flag);
  for(const phase of ['descent','surface','interior','handover','greenhouse','circuit','leak','solar','radiation','ice','garden','comms','explore','return']){
    const result=game.state.mission.stageResults[phase];assert.ok(result,`${difficulty}/${phase} completed without a recorded grade`);assert.ok(result.stars>=2,`${difficulty}/${phase} lost its completed result`);assert.equal(result.difficulty,difficulty);
  }
  assert.ok(missionStars(game.state)>=2,'A completed strict-mode campaign cannot lose its rating because a stage result is absent');
});

test('fixture: greenhouse damage changes the later harvest without blocking meal or health care', () => {
  const good = new Game(), poor = new Game();
  for (const [game, damaged] of [[good, false], [poor, true]]) {
    game.state.mission.flags.greenhouseDamaged = damaged;
    game.state.mission.resources.food = 20;
    enterChapter(game, 'garden'); choose(game, 'begin');
    walk(game, ROOM_OBJECTS.left); press(game);evidenceDecision(game,'narrative:plant-comparison','bigger-is-better','matched-controls');choose(game, 'plant');solveStation(game,'grow');
    walk(game, ROOM_OBJECTS.middle); press(game); choose(game, 'fresh');solveStation(game,'meal');
    walk(game, ROOM_OBJECTS.right); press(game);solveStation(game,'signal');
    assert.equal(game.state.chapter.fed && game.state.chapter.health, true);
  }
  assert.equal(good.state.mission.resources.food, 30);
  assert.equal(poor.state.mission.resources.food, 19);
});

test('fixture: partial greenhouse keeps spent supplies across paid retry and remains continuable', () => {
  const game = new Game(); enterChapter(game, 'greenhouse'); choose(game, 'begin');
  fly(game, GREENHOUSE_CONFIG.damage[0]); press(game);
  // Physical return to the dock, then plan and repair only the known site.
  fly(game, GREENHOUSE_CONFIG.drone.start); press(game); choose(game, 'diagnose');
  choose(game, `repair:${GREENHOUSE_CONFIG.damage[0].id}`);solveStation(game,'seal');choose(game, 'finish');
  const before = structuredClone(game.state.mission.resources);
  assert.deepEqual(game.state.story.choices.map(choice=>choice.id),['accept'],'Result continues the story without a shopping-style retry menu');
  game.retry();step(game);
  assert.equal(game.state.mission.resources.water, before.water - GREENHOUSE_CONFIG.costs.retry.water);
  assert.equal(game.state.mission.resources.power, before.power - GREENHOUSE_CONFIG.costs.retry.power);
  assert.equal(game.state.chapter.view.repairedCount, 1);
  game.retry();
  assert.equal(game.state.chapter.view.repairedCount, 1, 'R may not erase paid repairs');
  assert.ok(game.state.chapter.view.phase === 'inspection' || game.state.story, 'retry softlocked the chapter');
});

test('fixture: return launch refuses weather or crew bypass and reading does not create clearance', () => {
  const game = new Game(); enterChapter(game, 'return');
  const before = JSON.stringify(game.state);tick(game,60);
  assert.equal(JSON.stringify(game.state), before);
  choose(game,'begin');walk(game,RETURN_OBJECTS.lander);press(game);
  assert.equal(game.state.chapter.phase,'preflight');
  assert.equal(Boolean(game.state.chapter.flags.returnLaunched),false);
  assert.equal(game.state.chapter.readiness.weather,false);
});

test('fixture: zero supplies and prior damage recover through real exploration and finite return cache',()=>{
  const game=new Game();
  for(const key of Object.keys(game.state.mission.resources))game.state.mission.resources[key]=0;
  Object.assign(game.state.mission.flags,{greenhouseDamaged:true,powerShortagePending:true,dustStormWarning:true});
  enterChapter(game,'explore');choose(game,'begin');
  walk(game,EXPLORE_OBJECTS.charge);press(game);
  waitFor(game,()=>!game.state.chapter.process,'manual recharge');
  assert.equal(game.state.chapter.flags.exploreManualRechargeUsed,true);
  walk(game,EXPLORE_OBJECTS.shortRoute);press(game);droneSurvey(game,3);
  walk(game,{x:700,y:180});walk(game,{x:730,y:280});walk(game,EXPLORE_OBJECTS.sample);press(game);solveStation(game,'seal');waitFor(game,()=>game.state.chapter.phase==='cleanup','sample seal');
  walk(game,{x:730,y:405});walk(game,{x:485,y:405});walk(game,EXPLORE_OBJECTS.cleanup);while(game.state.chapter.phase==='cleanup')press(game);
  walk(game,{x:485,y:450});leave(game,EXPLORE_OBJECTS.exit,'return');
  assert.equal(game.state.chapter.requirements.power,26,'Poor solar cleaning must raise later preparation needs');
  assert.equal(game.state.chapter.requirements.food,19,'Greenhouse damage must raise later meal requirements');
  earthReturn(game);
  assert.equal(game.state.mission.flags.greenhouseDamaged,true);
  assert.equal(game.state.mission.flags.powerShortagePending,true);
  assert.ok(Object.values(game.state.chapter.reserveUsed).some(n=>n>0));
});

test('fixture: depleted greenhouse inspection keeps a safe partial outcome and continues the crew story',()=>{
  for(const battery of [0,30]){
    const game=new Game();
    for(const key of Object.keys(game.state.mission.resources))game.state.mission.resources[key]=0;
    game.state.mission.resources.battery=battery;
    enterChapter(game,'greenhouse');choose(game,'begin');
    if(battery){
      for(const site of GREENHOUSE_CONFIG.damage){fly(game,site);press(game);}
      choose(game,'diagnose');
    }
    choose(game,'finish');choose(game,'accept');
    assert.equal(game.state.phase,'circuit');
    assert.equal(game.state.mission.flags.greenhouseDamaged,true);
    assert.equal(game.state.mission.flags.stage04BatteryDepleted,!battery);
    assert.equal(game.state.mission.resources.water,0);
    assert.equal(game.state.mission.resources.spareParts,0);
  }
});

test('fixture: evidence still precedes the sole low-supply circuit backup action',()=>{
  const game=new Game();game.state.mission.resources.power=0;game.state.mission.resources.spareParts=0;
  enterChapter(game,'circuit');choose(game,'begin');
  walk(game,ROOM_OBJECTS.right);press(game);
  assert.equal(game.state.story,null);
  assert.equal(game.state.chapter.fixed,false);
  for(const object of [ROOM_OBJECTS.left,ROOM_OBJECTS.middle]){walk(game,object);press(game);choose(game,'continue');}
  walk(game,ROOM_OBJECTS.right);press(game);evidenceDecision(game,'narrative:circuit-evidence','clean-glass','trace-inverter');choose(game,'confirm');
  tick(game,13);press(game);choose(game,'bypass');solveStation(game,'inverter');
  assert.equal(game.state.mission.flags.inverterBypassed,true);
  assert.equal(game.state.mission.resources.power,0);
  leave(game,ROOM_OBJECTS.exit,'leak');assert.equal(game.state.phase,'leak');
});

test('fixture: depleted solar supplies follow the clues before keeping the crew safely inside',()=>{
  const game=new Game();game.state.mission.resources.oxygen=0;game.state.mission.resources.battery=0;
  enterChapter(game,'solar');choose(game,'begin');
  for(const id of ['clue:dust','clue:output','diagnose','all-clear','accept'])choose(game,id);
  assert.equal(game.state.phase,'radiation');
  assert.equal(game.state.mission.flags.powerShortagePending,true);
  assert.equal(game.state.mission.resources.oxygen,0);
});

test('fixture: zero supplies do not prevent the complete physical radiation precaution route',()=>{
  const game=new Game();for(const key of Object.keys(game.state.mission.resources))game.state.mission.resources[key]=0;
  enterChapter(game,'radiation');radiation(game);
  assert.equal(game.state.phase,'ice');assert.equal(game.state.mission.flags.radiationMissionComplete,true);
});

test('fixture: crop, dinner and health jobs remain ordered and continue with depleted supplies',()=>{
  for(const food of [0,5]){
    const game=new Game();
    Object.assign(game.state.mission.resources,{power:0,water:0,food});
    game.state.mission.flags.greenhouseDamaged=true;
    enterChapter(game,'garden');choose(game,'begin');
    walk(game,ROOM_OBJECTS.right);press(game);assert.equal(game.state.chapter.health,false);
    walk(game,ROOM_OBJECTS.middle);press(game);assert.equal(game.state.chapter.fed,false);assert.equal(game.state.story,null);
    walk(game,ROOM_OBJECTS.exit);press(game);assert.equal(game.state.phase,'garden');
    walk(game,ROOM_OBJECTS.left);press(game);evidenceDecision(game,'narrative:plant-comparison','bigger-is-better','matched-controls');choose(game,'ration');solveStation(game,'meal');
    walk(game,ROOM_OBJECTS.middle);press(game);choose(game,food?'packed':'share');solveStation(game,'meal');
    walk(game,ROOM_OBJECTS.right);press(game);solveStation(game,'signal');
    assert.equal(game.state.chapter.fed&&game.state.chapter.health,true);
    assert.equal(game.state.mission.resources.food,0);
    leave(game,ROOM_OBJECTS.exit,'comms');assert.equal(game.state.phase,'comms');
    comms(game);assert.equal(game.state.phase,'explore');
  }
});

test('fixture: each difficulty applies actual supplies and keeps mode and seed through Retry',()=>{
  for(const difficulty of ['normal','hard','extreme']){
    const game=new Game({difficulty,seed:7});
    assert.deepEqual(game.state.mission.resources,difficultyRules(difficulty).entrySupplies);
    game.start();choose(game,'begin');tick(game,.5,{left:true});game.retry();
    assert.equal(game.state.mission.settings.difficulty,difficulty);assert.equal(game.state.mission.seed,7);
  }
  assert.notEqual(new Game().state.mission.seed,new Game().state.mission.seed,'Fresh missions need varied seeds');
});

test('fixture: Retry retains corrected evidence and starts a clean Extreme grading attempt without extra stock',()=>{
  const first=new Game({difficulty:'extreme',seed:7}),learned=new Game({difficulty:'extreme',seed:7});
  enterChapter(first,'circuit');circuit(first);
  enterChapter(learned,'circuit');circuit(learned,{retryLearning:true});
  assert.equal(first.state.mission.stageResults.circuit.stars,2);
  assert.equal(learned.state.mission.stageResults.circuit.stars,3);
  assert.equal(learned.state.mission.stageAttempts.circuit,2);
  assert.deepEqual(learned.state.mission.resources,first.state.mission.resources,'Learning on Retry cannot grant supplies');
  assert.equal(learned.state.mission.narrative.decisions['circuit-evidence'].mistakes,1,'Past learning remains recorded while the new attempt earns its own grade');
});

test('fixture: varied seeded terrain completes via actual pointer pipes on attempt one at every difficulty',()=>{
  const layouts=[];
  for(const difficulty of ['normal','hard','extreme'])for(const seed of [7,19]){
    const game=new Game({difficulty,seed});enterChapter(game,'ice');choose(game,'begin');walk(game,ICE_OBJECTS.drill);press(game);
    const drill=game.state.chapter.driller;
    assert.equal(drill.seed,chapterSeed(seed,'ice'));assert.equal(drill.terrain.difficulty,difficulty);
    layouts.push(JSON.stringify([drill.pockets.map(pocket=>[pocket.x,pocket.y,pocket.rx,pocket.ry]),drill.rocks]));
    const route=harvestRoute(drill);assert.ok(route&&route.cost<=200,`${difficulty}/${seed} must remain playable within the original budget`);
    for(const point of route.path){
      if(drill.status==='ready')break;
      step(game,{pointer:{...point,pressed:true}});step(game);
      waitFor(game,()=>drill.activeBore===null,'mode/seed real pipe');assert.equal(drill.pipes.at(-1).blocked,false);
    }
    waitFor(game,()=>drill.status==='ready','mode/seed finite harvesting',30);
    assert.equal(drill.collected,7);assert.equal(drill.attempt,1,'No difficulty may force a Retry gate');assert.equal(drill.scansRemaining,1);
    press(game);assert.equal(game.state.chapter.resources.ice,7);
  }
  assert.equal(new Set(layouts).size,layouts.length,'Different seeds and modes must produce different layouts');
});
