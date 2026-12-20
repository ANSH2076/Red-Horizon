import test from 'node:test';
import assert from 'node:assert/strict';
import {createExploreState,updateExplore,interactExplore,EXPLORE_OBJECTS} from './members/stage8/campaign/explore.js';

const DT=.05;
function start(route='long',resources={}){
  const s=createExploreState({battery:100,...resources});
  interactExplore(s,EXPLORE_OBJECTS[route+'Route']);
  assert.equal(s.phase,'surveying');
  assert.ok(s.drone&&s.landmarks,'The survey needs an actual drone and scan points');
  return s;
}
function advance(s,seconds,input={}){for(let t=0;t<seconds-1e-8;t+=DT)updateExplore(s,DT,input);}
function fly(s,target,held=false){
  for(let i=0;i<1600;i++){
    const dx=target.x-s.drone.x,dy=target.y-s.drone.y;
    if(Math.hypot(dx,dy)<6)return;
    updateExplore(s,DT,{left:dx< -3,right:dx>3,up:dy< -3,down:dy>3,use:held});
  }
  assert.fail('Drone failed to reach the landmark');
}
function scan(s){updateExplore(s,DT,{interact:true,use:true});updateExplore(s,DT,{});}

test('survey idle time and distant held interaction cannot replace visiting scan points',()=>{
  const s=start();
  assert.equal(s.landmarks.length,5);
  const before=s.resources.battery;
  advance(s,90,{interact:true,use:true});
  assert.equal(s.phase,'surveying');assert.equal(s.surveyProgress,0);
  assert.equal(s.resources.battery,before);
  assert.equal(s.landmarks.filter(p=>p.scanned).length,0);
  assert.equal(s.needsDroneControls,true);
});

for(const [route,count,cost,reward] of [['short',3,16,5],['long',5,40,12]])test(`${route} survey earns every scan by flight and conserves its original battery budget`,()=>{
  const s=start(route),science=s.resources.scienceScore;
  assert.equal(s.landmarks.length,count);
  for(const point of s.landmarks){
    fly(s,point);scan(s);assert.equal(point.scanned,true);
    assert.ok(s.resources.battery>=0);
  }
  assert.equal(s.phase,'sampling');assert.equal(s.process,null);
  assert.equal(s.needsDroneControls,false);
  assert.equal(s.checkpoint,'survey-complete');
  assert.ok(Math.abs(s.resources.battery-(100-cost))<1e-8);
  assert.equal(s.resources.scienceScore,science+reward);
  const battery=s.resources.battery,earned=s.resources.scienceScore;
  advance(s,5,{interact:true});
  assert.equal(s.resources.battery,battery);assert.equal(s.resources.scienceScore,earned);
});

test('held E cannot scan a second landmark until released',()=>{
  const s=start('short');fly(s,s.landmarks[0]);
  updateExplore(s,DT,{interact:true,use:true});
  assert.equal(s.landmarks[0].scanned,true);
  fly(s,s.landmarks[1],true);
  advance(s,1,{interact:true,use:true});
  assert.equal(s.landmarks[1].scanned,false);
  updateExplore(s,DT,{});scan(s);
  assert.equal(s.landmarks[1].scanned,true);
});

test('mouse selection flies toward the point and only scans after physical arrival',()=>{
  const s=start('short'),point=s.landmarks[0],origin={...s.drone};
  updateExplore(s,DT,{pointer:{x:point.x,y:point.y,pressed:true}});
  assert.ok(Math.hypot(s.drone.x-origin.x,s.drone.y-origin.y)<=9.000001);
  assert.equal(point.scanned,false);
  for(let n=0;n<1000&&!point.scanned;n++)updateExplore(s,DT,{});
  assert.equal(point.scanned,true);
  assert.ok(Math.hypot(s.drone.x-point.x,s.drone.y-point.y)<=36);
  assert.equal(s.phase,'surveying');
});

test('zero battery has a finite free-crank recovery and a stalled survey retains earned scans',()=>{
  const empty=createExploreState({power:0,battery:0});
  interactExplore(empty,EXPLORE_OBJECTS.longRoute);assert.equal(empty.phase,'planning');
  interactExplore(empty,EXPLORE_OBJECTS.charge);advance(empty,9);
  interactExplore(empty,EXPLORE_OBJECTS.longRoute);assert.equal(empty.phase,'surveying');
  fly(empty,empty.landmarks[0]);scan(empty);empty.resources.battery=0;
  fly(empty,empty.landmarks[1]);scan(empty);assert.equal(empty.landmarks[1].scanned,false);
  fly(empty,{x:150,y:400});scan(empty);advance(empty,9);
  assert.equal(empty.landmarks[0].scanned,true);
  assert.equal(empty.resources.battery,100);assert.equal(empty.flags.exploreManualRechargeUsed,true);
  for(const p of empty.landmarks.filter(p=>!p.scanned)){fly(empty,p);scan(empty);}
  assert.equal(empty.phase,'sampling');assert.equal(empty.resources.battery,68);
});

test('pause, invalid time and JSON restore retain the real drone and earned survey state',()=>{
  const s=start('short');fly(s,s.landmarks[0]);scan(s);
  for(const dt of [0,-1,NaN,Infinity]){const before=JSON.stringify(s);updateExplore(s,dt,{right:true,interact:true});assert.equal(JSON.stringify(s),before);}
  s.paused=true;const before=JSON.stringify(s);advance(s,3,{right:true,interact:true});assert.equal(JSON.stringify(s),before);
  s.paused=false;const restored=JSON.parse(JSON.stringify(s));
  for(const state of [s,restored])for(const p of state.landmarks.filter(p=>!p.scanned)){fly(state,p);scan(state);}
  assert.deepEqual(restored,s);assert.equal(s.phase,'sampling');
});
