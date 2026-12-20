import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createHomecoming, updateHomecoming, finishHomecomingCredits,
  HOMECOMING_GATES, HOMECOMING_OBJECTS,
} from './homecoming.js';

const DT=.05;
function step(h,input={}){updateHomecoming(h,DT,input);}
function until(h,predicate,inputs=()=>({}),limit=4000){
  for(let i=0;i<limit;i++){
    if(predicate())return;
    step(h,inputs(h));
  }
  assert.fail(`Homecoming stuck in ${h.phase}: ${h.message}`);
}
function press(h){step(h,{interact:true});step(h);}
function walk(h,target){
  const phase=h.phase;
  until(h,()=>h.phase!==phase||Math.hypot(h.actor.x-target.x,h.actor.y-target.y)<12,()=>({
    left:h.actor.x>target.x+4,right:h.actor.x<target.x-4,
    up:h.actor.y>target.y+4,down:h.actor.y<target.y-4,
  }));
}
function reachLab(h){
  until(h,()=>h.phase==='splashdown',()=>{
    const target=HOMECOMING_GATES[h.gateIndex];
    return target?{left:h.capsule.x>target.x+8,right:h.capsule.x<target.x-8}:{};
  });
  assert.equal(h.gateIndex,2);
  until(h,()=>h.phase==='recovery');
  assert.equal(h.crew.some(person=>person.recovered),false);
  press(h);
  assert.equal(h.capsuleHatchOpen,true);
  walk(h,HOMECOMING_OBJECTS.rescueHatch);press(h);
  until(h,()=>h.phase==='celebration');
  assert.ok(h.crew.every(person=>person.recovered));
  walk(h,HOMECOMING_OBJECTS.celebrationMarker);
  assert.equal(h.phase,'lab-intro');
  assert.match(h.message,/days later/i);
  until(h,()=>h.phase==='lab');
}
function align(h){
  until(h,()=>Math.abs(h.activeInstrument.focus-h.activeInstrument.target)<.035,()=>({
    left:h.activeInstrument.focus>h.activeInstrument.target,
    right:h.activeInstrument.focus<h.activeInstrument.target,
  }),100);
}

test('real input recovers the named crew, celebrates, performs three analyses and waits for rolling credits',()=>{
  const mission={resources:{water:0,oxygen:0,power:0},flags:{sampleCollected:true,sampleSealed:true,contaminationCleaned:true}};
  const before=JSON.stringify(mission),h=createHomecoming(mission);
  assert.deepEqual(h.crew.map(person=>[person.id,person.name]),[['leo','Jack'],['mira','Emma'],['nia','Chloe'],['ari','Noah']]);
  assert.equal(finishHomecomingCredits(h),false,'Credits cannot bypass the playable ending');
  reachLab(h);
  assert.equal(h.labFindings.length,3);
  for(let index=0;index<3;index++){
    walk(h,{x:HOMECOMING_OBJECTS.instruments[index].x,y:330});press(h);
    assert.equal(h.activeInstrument.index,index);
    align(h);press(h);
    assert.ok(h.labDone.includes(index));
    assert.equal(h.activeInstrument,null);
    assert.equal(h.labResult.result,h.labFindings[index].result);
  }
  assert.deepEqual(h.labDone,[0,1,2]);
  walk(h,HOMECOMING_OBJECTS.labExit);
  assert.equal(h.phase,'credits','Walking out after the third task needs no extra E');
  for(let i=0;i<1000;i++)step(h,{interact:true,right:true});
  assert.equal(h.phase,'credits','The host owns the real rolling credits');
  assert.equal(h.completed,false);
  assert.equal(finishHomecomingCredits(h),true);
  assert.equal(h.phase,'complete');
  assert.equal(h.completed,true);
  assert.equal(finishHomecomingCredits(h),false);
  assert.equal(JSON.stringify(mission),before,'Homecoming never spends or fabricates mission supplies');
});

test('missed gates, malformed time and pauses remain bounded and recoverable',()=>{
  const h=createHomecoming({flags:{}});
  for(const dt of [0,-1,NaN,Infinity]){
    const before=JSON.stringify(h);updateHomecoming(h,dt,{right:true,interact:true});
    assert.equal(JSON.stringify(h),before);
  }
  assert.doesNotThrow(()=>updateHomecoming(h,DT,null));
  h.paused=true;
  let before=JSON.stringify(h);updateHomecoming(h,10,{right:true});
  assert.equal(JSON.stringify(h),before);
  h.paused=false;
  for(let i=0;i<500;i++)step(h,{left:true,down:true,pointer:{x:NaN,y:Infinity,pressed:true}});
  assert.equal(h.phase,'reentry');
  assert.ok(h.gateIndex<2,'Wrong-way flight cannot skip the physical corridor');
  assert.ok(Number.isFinite(h.capsule.x)&&h.capsule.x>=60&&h.capsule.x<=900);
  before=h.time;updateHomecoming(h,1000,{});
  assert.ok(h.time-before<=.051,'A resumed tab cannot jump to a later scene');
  reachLab(h);
  assert.deepEqual(h.labDone,[],'No result appears while travelling or waiting');
});

test('lab results require changed focus and a fresh capture edge, with honest missing-sample and JSON continuation',()=>{
  const h=createHomecoming({flags:{}});reachLab(h);
  assert.ok(h.labFindings.every(card=>card.integrity==='no-sample'));
  walk(h,{x:240,y:330});press(h);
  for(let i=0;i<400;i++)step(h,{interact:true});
  assert.deepEqual(h.labDone,[],'Held E or idle time cannot analyse a sample');
  assert.equal(h.labResult,null);
  step(h);
  align(h);
  const restored=JSON.parse(JSON.stringify(h));
  for(const input of [{},{interact:true},{interact:true},{},{right:true}]){
    step(h,input);step(restored,input);
    assert.deepEqual(restored,h);
  }
  assert.deepEqual(h.labDone,[0]);
  assert.equal(h.labResult.integrity,'no-sample');
  assert.equal(h.activeInstrument,null);
  walk(h,{x:480,y:330});press(h);
  step(h,{pointer:{x:406,y:360,pressed:true}});step(h);
  assert.equal(h.labDone.length,1,'A pointer adjustment alone cannot invent a result');
  assert.ok(Math.abs(h.activeInstrument.focus-.31)<.01);
  step(h,{pointer:{x:780,y:425,pressed:true}});step(h);
  assert.deepEqual(h.labDone,[0,1],'Pointer capture uses the same physical calibration guard');
  walk(h,HOMECOMING_OBJECTS.labExit);
  assert.equal(h.phase,'lab','An exit visit cannot bypass unfinished instruments');
});
