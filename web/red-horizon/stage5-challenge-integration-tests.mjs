import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from './engine.js';
import {enterChapter,finishCampaignStation} from './campaign.js';
import {inspectionSites,LEAK_OBJECTS,repairDemo,operateDemo,dismissDiscovery,updateDemo,interactDemo} from './stage5-challenge.js';

function game({water=68,battery=90,oxygen=90,seed=7}={}){
  const g=new Game({difficulty:'normal',seed});
  Object.assign(g.state.mission.resources,{water,battery,oxygen});
  enterChapter(g,'leak');g.chooseStory(g.state.story.choices[0].id);
  return g;
}
function tick(g,seconds,input={}){for(let i=0;i<Math.ceil(seconds/.05);i++)g.update(.05,input);}
function at(g,p,input={interact:true}){Object.assign(g.state.player,{x:p.x,y:p.y});g.update(.05,input);}
function read(g){while(g.state.leak.activeDiscovery)assert.equal(dismissDiscovery(g.state.leak),true);g.update(.05);}
function air(g){
  const l=g.state.leak,site=inspectionSites()[l.caseId];
  for(const point of inspectionSites())at(g,point);
  assert.ok(l.inspected.every(Boolean));assert.equal(l.diagnosed,true);
  at(g,LEAK_OBJECTS.patchkit);at(g,site);assert.equal(l.repairOpen,true);
  assert.equal(g.state.stationChallenge,null);
  repairDemo(l,{moveX:-28,moveY:18});repairDemo(l,{confirm:true});
  for(const tab of [0,1,2])repairDemo(l,{tab});repairDemo(l,{confirm:true});
  g.update(.05);assert.equal(l.leakSealed,true);assert.equal(l.pressureVerified,false);
  at(g,site);tick(g,4.1);assert.equal(l.pressureVerified,true);assert.equal(l.activeDiscovery,'seal');read(g);
  at(g,LEAK_OBJECTS.pressureStation);assert.equal(l.pressureRestored,true);assert.equal(l.activeDiscovery,'pressure');read(g);
}
function wrap(g){at(g,LEAK_OBJECTS.heater,{use:true});assert.equal(g.state.prompt.key,'HOLD E');tick(g,1.6,{use:true});assert.equal(g.state.leak.insulationFixed,true);read(g);}
function oxygen(g){
  at(g,LEAK_OBJECTS.oxygen);const l=g.state.leak;assert.equal(l.task,'oxygen');
  operateDemo(l,{water:true});operateDemo(l,{route:true});
  for(let i=0;i<4&&!l.oxygenRestored;i++){tick(g,1);assert.ok(l.cellNeedle>=.3&&l.cellNeedle<=.7);operateDemo(l,{pulse:true});g.update(.05);}
  assert.equal(l.oxygenRestored,true);read(g);
}
function heat(g,{leaveUnread=false,mistake=false}={}){
  at(g,LEAK_OBJECTS.heater);const l=g.state.leak;assert.equal(l.task,'heat');operateDemo(l,{sensor:true});
  if(mistake)operateDemo(l,{lock:true});
  operateDemo(l,{power:2});for(let i=0;i<200&&l.temperature<68;i++)g.update(.05);
  operateDemo(l,{power:1});for(let i=0;i<200&&l.temperature<77;i++)g.update(.05);
  operateDemo(l,{lock:true});g.update(.05);assert.equal(l.heatRestored,true);if(!leaveUnread)read(g);
}

for(const order of ['oxygen-first','heat-first'])test(`low-entry campaign completes both manual stations: ${order}`,()=>{
  const g=game({water:0,battery:0,oxygen:0}),l=g.state.leak;
  assert.deepEqual(l.entryCache,{water:12,battery:28});assert.equal(l.water,12);assert.equal(l.battery,28);
  air(g);wrap(g);
  if(order==='oxygen-first'){oxygen(g);heat(g);}else{heat(g);oxygen(g);}
  assert.equal(l.allStable,true);assert.ok(l.water>=3);assert.ok(l.battery>0);
  assert.equal(g.state.mission.discoveries.filter(card=>card.id.startsWith('leak-')).length,5);
  assert.equal(g.state.mission.settings.difficulty,'normal');
  at(g,LEAK_OBJECTS.exit,{});assert.equal(g.state.phase,'solar');assert.equal(g.state.mission.flags.habitatSafe,true);
});

test('entry preserves larger carried stocks and all diagnosis cases stay reachable',()=>{
  const seen=new Set();
  for(let seed=0;seed<30;seed++){
    const g=game({water:67,battery:83,seed}),l=g.state.leak;seen.add(l.caseId);
    assert.deepEqual(l.entryCache,{water:0,battery:0});assert.equal(l.water,67);assert.equal(l.battery,83);
    for(const site of inspectionSites())at(g,site);assert.equal(l.diagnosed,true);
  }
  assert.deepEqual([...seen].sort(),[0,1,2]);
});

test('fact cards freeze45 game seconds, actions, resources and campaign actor until Continue',()=>{
  const g=game();air(g);wrap(g);heat(g,{leaveUnread:true});
  const l=g.state.leak,model=structuredClone(l),p=structuredClone(g.state.player);
  tick(g,45,{right:true,up:true,use:true,interact:true});
  operateDemo(l,{sensor:true,power:2,lock:true});repairDemo(l,{confirm:true});interactDemo(l,LEAK_OBJECTS.exit);
  assert.deepEqual(l,model);assert.equal(g.state.player.x,p.x);assert.equal(g.state.player.y,p.y);
  assert.equal(l.activeDiscovery,'heat');assert.equal(dismissDiscovery(l),true);
  g.update(.05,{right:true});assert.ok(g.state.player.x>p.x);
});

test('repair, station and setback each freeze movement; retired generic tasks cannot complete work',()=>{
  const g=game(),l=g.state.leak;at(g,inspectionSites()[l.caseId]);at(g,LEAK_OBJECTS.patchkit);at(g,inspectionSites()[l.caseId]);
  const p=structuredClone(g.state.player);tick(g,1,{right:true,down:true});assert.equal(g.state.player.x,p.x);assert.equal(g.state.player.y,p.y);
  assert.equal(g.beginStation('leak-seal','seal'),false);finishCampaignStation(g,'leak-seal');assert.equal(l.leakSealed,false);
  repairDemo(l,{cancel:true});
  const station=game();air(station);at(station,LEAK_OBJECTS.oxygen);const x=station.state.player.x;
  tick(station,1,{right:true});assert.equal(station.state.player.x,x);
  const working=station.state.leak;working.water=0;operateDemo(working,{water:true,pulse:true});
  assert.equal(working.setback,true);tick(station,1,{right:true});assert.equal(station.state.player.x,x);
  const checkpoint=station._checkpoint;station.saveCheckpoint('unsafe');assert.equal(station._checkpoint,checkpoint);
});

test('Retry retains earned/read facts and highest mistakes, rebuilds unread queue, clears stale sounds and restores spent stocks once',()=>{
  const g=game({water:0,battery:0});air(g);const safe=structuredClone(g._checkpoint.leak);
  wrap(g);heat(g,{leaveUnread:true,mistake:true});
  assert.equal(g.state.leak.activeDiscovery,'heat');assert.equal(g.state.leak.checkpoint,'air-ready');
  assert.equal(g.state.leak.lastSound,'heat-ready');assert.equal(g.state.leak.mistakes,1);
  g.retry();const l=g.state.leak;
  assert.equal(l.water,safe.water);assert.equal(l.battery,safe.battery);assert.deepEqual(l.entryCache,{water:12,battery:28});
  assert.deepEqual(l.discoveryQueue,['heat']);assert.equal(l.activeDiscovery,'heat');
  for(const id of ['seal','pressure','insulation'])assert.ok(l.readDiscoveries.includes(id));
  assert.ok(l.discoveries.includes('heat'));assert.equal(l.mistakes,1);assert.equal(l.audioSerial,0);assert.equal(l.lastSound,'');
  const frozen=JSON.stringify(l);updateDemo(l,.05,{use:true},LEAK_OBJECTS.heater);assert.equal(JSON.stringify(l),frozen);
  read(g);assert.equal(l.activeDiscovery,'');g.retry();assert.equal(g.state.leak.activeDiscovery,'');assert.ok(g.state.leak.readDiscoveries.includes('heat'));
});

test('wrong oxygen routing spends supplies without giving oxygen and cannot overwrite safe checkpoint',()=>{
  const g=game({water:0,battery:0});air(g);const l=g.state.leak,checkpoint=g._checkpoint;
  at(g,LEAK_OBJECTS.oxygen);operateDemo(l,{water:true});tick(g,1);
  const before={water:l.water,battery:l.battery,oxygen:l.oxygen};operateDemo(l,{pulse:true});g.update(.05);
  assert.equal(l.water,before.water-1);assert.equal(l.battery,before.battery-2);assert.equal(l.oxygen,before.oxygen);assert.equal(l.mistakes,1);
  assert.equal(g._checkpoint,checkpoint);g.retry();assert.equal(g.state.leak.mistakes,1);assert.equal(g.state.leak.water,12);
});

test('oxygen work with too little remaining heater budget retains the earlier recoverable checkpoint',()=>{
  const g=game({water:0,battery:0});air(g);const safe=g._checkpoint;
  g.state.leak.battery=16;oxygen(g);
  assert.equal(g.state.leak.battery,4);assert.equal(g.state.leak.checkpoint,'air-ready');assert.equal(g._checkpoint,safe);
  wrap(g);at(g,LEAK_OBJECTS.heater);operateDemo(g.state.leak,{sensor:true,power:2});tick(g,5);
  assert.equal(g.state.leak.setback,true);assert.equal(g._checkpoint,safe);
  g.retry();assert.equal(g.state.leak.battery,28);assert.equal(g.state.leak.setback,false);
});

test('a fresh reheating task must lock its own thermostat before hatch completion',()=>{
  const g=game();air(g);wrap(g);oxygen(g);heat(g);const l=g.state.leak;
  l.temperature=68;at(g,LEAK_OBJECTS.heater);assert.equal(l.heatRestored,false);
  operateDemo(l,{sensor:true,power:1});tick(g,1);operateDemo(l,{cancel:true});g.update(.05);
  assert.ok(l.temperature>=72);assert.equal(l.allStable,false);at(g,LEAK_OBJECTS.exit);assert.equal(g.state.phase,'leak');
  at(g,LEAK_OBJECTS.heater);operateDemo(l,{lock:true});read(g);assert.equal(l.allStable,true);
});
