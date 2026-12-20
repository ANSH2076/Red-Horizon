import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadiationState,updateRadiation,interactRadiation,RADIATION_OBJECTS,RADIATION_MONITOR_TARGETS} from './radiation.js';
import {drawRadiation} from './radiation-draw.js';

const inside={x:700,y:250};
const at=(s,id)=>interactRadiation(s,RADIATION_OBJECTS[id]);
function advance(s,seconds,player=inside){
  for(let t=0;t<seconds-1e-8;t+=.05)updateRadiation(s,.05,{},player);
}
function gather(){
  const s=createRadiationState();
  at(s,'monitor');at(s,'shelter');
  for(const id of ['mira','nia','ari'])at(s,id);
  advance(s,14);
  return s;
}
function startWaiting(){
  const s=gather();at(s,'vent');at(s,'headcount');return s;
}

test('reading the local monitor unlocks shelter investigation, without choosing a room',()=>{
  const s=createRadiationState();
  const result=interactRadiation(s,{x:150,y:170});
  assert.equal(result.action,'monitor-read');
  assert.equal(s.monitorRead,true);
  assert.equal(s.phase,'shelter');
  assert.equal(s.shelterChosen,false);
  assert.equal(s.complete,false);
});

test('wrong-first window and workshop choices explain a recoverable error without unlocking shelter',()=>{
  const s=createRadiationState();
  assert.equal(at(s,'shelter').action,'hint');
  assert.equal(s.shelterChosen,false);
  at(s,'monitor');
  assert.equal(at(s,'window').action,'wrong-room');
  assert.match(s.message,/view.*shield|shield.*view/i);
  assert.equal(s.shelterChosen,false);
  assert.equal(at(s,'workshop').action,'wrong-room');
  assert.match(s.message,/work bay|workshop/i);
  assert.equal(s.shelterChosen,false);
  assert.equal(at(s,'shelter').action,'shelter-chosen');
  assert.equal(s.flags.radiationShelterChosen,true);
});

test('the physical crew route, ventilation, headcount and local all-clear guard the exit',()=>{
  const s=createRadiationState();
  at(s,'exit');at(s,'headcount');at(s,'status');
  advance(s,30);
  assert.equal(s.complete,false);
  assert.equal(s.alertEnded,false);
  at(s,'monitor');at(s,'shelter');
  assert.equal(at(s,'vent').action,'ventilation-kept');
  at(s,'mira');at(s,'nia');
  advance(s,14);
  at(s,'headcount');
  assert.equal(s.headcountConfirmed,false,'Ari cannot be skipped');
  at(s,'ari');
  assert.equal(s.crew.find(c=>c.id==='ari').arrived,false,'calling is not teleporting');
  at(s,'headcount');
  assert.equal(s.headcountConfirmed,false,'crew must physically reach the room');
  advance(s,8);
  assert.equal(s.flags.radiationCrewGathered,true);
  assert.equal(s.crew.filter(c=>c.arrived).length,4);
  assert.equal(at(s,'headcount').action,'headcount-confirmed');
  advance(s,9);
  assert.equal(s.alertEnded,true);
  assert.equal(s.allClearRead,false,'a clock never replaces the instrument check');
  assert.notEqual(at(s,'exit').action,'complete');
  assert.equal(at(s,'status').action,'all-clear-read');
  assert.match(s.message,/Background space radiation remains/);
  assert.equal(at(s,'exit').action,'complete');
  assert.equal(s.complete,true);
  assert.equal(s.flags.radiationMissionComplete,true);
  assert.equal(s.flags.radiationAlertResolved,true);
  const snapshot=JSON.stringify(s);
  at(s,'exit');advance(s,15);
  assert.equal(JSON.stringify(s),snapshot,'completed chapter cannot pay or mutate twice');
});

test('pausing freezes interaction, crew movement and story time',()=>{
  const s=createRadiationState();at(s,'monitor');at(s,'shelter');at(s,'mira');
  s.paused=true;
  const frozen=JSON.stringify(s);
  at(s,'nia');updateRadiation(s,.05,{interact:true},inside);
  assert.equal(JSON.stringify(s),frozen);
  s.paused=false;
  updateRadiation(s,.05,{},inside);
  assert.notEqual(s.crew.find(c=>c.id==='mira').x,150);
});

test('invalid times cannot advance the chapter and giant frame gaps are capped',()=>{
  const s=startWaiting();
  for(const dt of [0,-1,NaN,Infinity,-Infinity,undefined]){
    const snapshot=JSON.stringify(s);updateRadiation(s,dt,{},inside);
    assert.equal(JSON.stringify(s),snapshot);
  }
  updateRadiation(s,3600,{},inside);
  assert.ok(s.waitTime<=.1,'hidden tabs cannot skip the all-clear');
  assert.equal(s.alertEnded,false);
  const unread=createRadiationState();
  updateRadiation(unread,.05,{interact:true},RADIATION_OBJECTS.monitor);
  assert.equal(unread.monitorRead,false,'only the host E edge interacts');
});

test('waiting requires everyone inside with circulation running, and never spends health',()=>{
  const s=gather();
  at(s,'headcount');assert.equal(s.headcountConfirmed,false,'fan must be checked');
  at(s,'vent');at(s,'headcount');
  advance(s,2,{x:200,y:400});
  assert.equal(s.waitTime,0,'player must also be in the shelter');
  advance(s,2,{x:NaN,y:250});
  assert.equal(s.waitTime,0,'invalid player is never considered sheltered');
  s.ventilationOn=false;
  advance(s,10);
  assert.equal(s.waitTime,0,'a stopped fan cannot be ignored');
  assert.equal(s.headcountConfirmed,false);
  at(s,'headcount');assert.equal(s.headcountConfirmed,false);
  assert.equal(at(s,'vent').action,'ventilation-kept');
  assert.equal(s.ventilationOn,true);
  at(s,'headcount');advance(s,9);
  assert.equal(s.alertEnded,true);
  assert.equal('crewHealth' in s,false);
  assert.equal('dose' in s,false);
  at(s,'vent');assert.equal(s.ventilationOn,true,'repeat E never switches essential air off');
});

test('serialized retry snapshots resume deterministically while retaining physical guards',()=>{
  const saved=createRadiationState();at(saved,'monitor');at(saved,'shelter');at(saved,'mira');
  advance(saved,2);
  const restored=JSON.parse(JSON.stringify(saved));
  for(const s of [saved,restored]){
    at(s,'exit');assert.equal(s.complete,false);
    at(s,'nia');at(s,'ari');advance(s,14);
    at(s,'vent');at(s,'headcount');advance(s,9);at(s,'status');at(s,'exit');
  }
  assert.deepEqual(restored,saved);
  assert.equal(restored.complete,true);
  const fresh=createRadiationState();
  assert.equal(fresh.monitorRead,false,'fresh retry is independent');
  assert.equal(fresh.complete,false);
});

test('crew and timers stay bounded and prompts follow the next physical job',()=>{
  const s=createRadiationState();
  updateRadiation(s,.05,{},RADIATION_OBJECTS.monitor);
  assert.equal(s.prompt.key,'E');
  assert.match(s.prompt.label,/monitor/i);
  at(s,'monitor');at(s,'shelter');
  for(const id of ['mira','nia','ari'])at(s,id);
  advance(s,1000);
  for(const c of s.crew){
    assert.ok(Number.isFinite(c.x)&&c.x>=585&&c.x<=885);
    assert.ok(Number.isFinite(c.y)&&c.y>=95&&c.y<=330);
  }
  assert.ok(s.time>=0&&s.time<120);
  assert.equal(s.waitTime,0);
  updateRadiation(s,.05,{},undefined);
  assert.equal(s.prompt,null);
});

test('the unread local all-clear wins over the completed crew check from beside its visible panel',()=>{
  const s=startWaiting();advance(s,9);
  const player={x:680,y:215};
  updateRadiation(s,.05,{},player);
  assert.match(s.prompt?.label??'',/read.*all-clear/i);
  assert.equal(interactRadiation(s,player).action,'all-clear-read');
  assert.equal(s.allClearRead,true);
});

test('monitor clicks need an actual nearby visit and preserve the explicit all-clear reading guard',()=>{
  const s=createRadiationState(),initial={x:150,y:155,pressed:true};
  updateRadiation(s,.05,{pointer:initial},{x:700,y:250});
  assert.equal(s.monitorRead,false,'clicking a distant instrument cannot read it');
  updateRadiation(s,.05,{},RADIATION_OBJECTS.monitor);
  updateRadiation(s,.05,{pointer:initial},RADIATION_OBJECTS.monitor);
  assert.equal(s.monitorRead,true);
  const held=JSON.stringify(s.discoveries);
  updateRadiation(s,.05,{pointer:initial},RADIATION_OBJECTS.monitor);
  assert.equal(JSON.stringify(s.discoveries),held,'held pointer never duplicates discoveries');
  const pending=startWaiting();advance(pending,9);
  const local={x:655,y:174,pressed:true};
  updateRadiation(pending,.05,{pointer:local},{x:400,y:400});
  assert.equal(pending.allClearRead,false);
  updateRadiation(pending,.05,{}, {x:680,y:215});
  assert.equal(pending.allClearRead,false,'approaching never reads the instrument automatically');
  updateRadiation(pending,.05,{pointer:local},{x:680,y:215});
  assert.equal(pending.allClearRead,true,'clicking the visible local-read strip works from nearby');
});

test('an ended alert still cannot be read before the crew, cabin-air and headcount checks',()=>{
  const s=gather();s.alertEnded=true;
  updateRadiation(s,.05,{pointer:{x:655,y:174,pressed:true}},{x:680,y:215});
  assert.equal(s.allClearRead,false);
  assert.equal(s.flags.radiationAlertResolved,false);
});

test('after reading all-clear, completed stations retire and walking through the hatch needs no extra E',()=>{
  const s=startWaiting();advance(s,9);at(s,'status');
  updateRadiation(s,.05,{}, {x:660,y:260});
  assert.equal(s.target,'exit');assert.equal(s.prompt,null);
  assert.match(s.objective,/walk|hatch/i);
  const before=s.messageTime;
  interactRadiation(s,{x:700,y:250});
  assert.equal(s.messageTime,before,'completed crew check cannot repeat its caption');
  updateRadiation(s,.05,{}, {x:850,y:450});
  assert.equal(s.complete,true);assert.equal(s.flags.radiationMissionComplete,true);
});

test('only corrective radiation feedback takes priority over the next action cue',()=>{
  const s=createRadiationState();at(s,'monitor');
  assert.equal(s.messagePriority,false);
  at(s,'window');assert.equal(s.messagePriority,true);
  at(s,'shelter');assert.equal(s.messagePriority,false);
});

test('the visible local-read strip matches its click target and the finished room gives one clear walking instruction',async()=>{
  const {createCanvas}=await import('/tmp/aditya-ice-canvas/node_modules/@napi-rs/canvas/index.js');
  const canvas=createCanvas(960,540),ctx=canvas.getContext('2d'),labels=[];
  const fillText=ctx.fillText.bind(ctx);
  ctx.fillText=(value,x,y)=>{labels.push({value,x,y,width:ctx.measureText(value).width});fillText(value,x,y);};
  const s=startWaiting();advance(s,9);
  let snapshot=JSON.stringify(s);drawRadiation(ctx,s,0,{reducedMotion:true});assert.equal(JSON.stringify(s),snapshot);
  const read=labels.find(item=>item.value==='READ ALL-CLEAR'),hit=RADIATION_MONITOR_TARGETS.status;
  assert.ok(read);assert.ok(read.x>=hit.x&&read.x<=hit.x+hit.w&&read.y>=hit.y&&read.y<=hit.y+hit.h);
  assert.ok(read.width<=hit.w-4,'read instruction fits the actual click strip');
  at(s,'status');labels.length=0;snapshot=JSON.stringify(s);drawRadiation(ctx,s,0,{reducedMotion:true});
  assert.equal(JSON.stringify(s),snapshot);
  assert.ok(labels.some(item=>item.value==='WALK TO ICE SUPPLIES →'));
  assert.equal(labels.filter(item=>item.value==='ALL-CLEAR').length,0,'two standalone all-clear labels no longer duplicate one another');
});
