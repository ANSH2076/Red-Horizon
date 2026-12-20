import test from 'node:test';
import assert from 'node:assert/strict';
import {createRouteChallenge,updateRouteChallenge} from './route-challenge.js';
import {drawRouteChallenge} from './route-challenge-draw.js';

const outside={x:500,y:340},inside={x:500,y:420};
function advance(s,seconds,player=outside,options={}){
  for(let i=0;i<Math.round(seconds/.05);i++)updateRouteChallenge(s,.05,player,options);
}

test('the marked surface lane includes both cargo spawn positions and its connected handoff route',()=>{
  const s=createRouteChallenge('surface','normal');
  for(const player of [{x:180,y:400},{x:630,y:400},{x:280,y:420},{x:760,y:420},{x:760,y:350},{x:800,y:265}]){
    updateRouteChallenge(s,.05,player);
    assert.equal(s.onRoute,true);
    assert.equal(s.warning,false);
    assert.equal(s.resetRequested,false);
  }
});

test('nearest-segment geometry handles turns, diagonal segments and finite endpoints',()=>{
  const s=createRouteChallenge('surface','extreme');
  for(const p of [{x:780,y:307.5},{x:760,y:360}]){
    updateRouteChallenge(s,.05,p);assert.equal(s.distance,0);assert.equal(s.onRoute,true);
  }
  updateRouteChallenge(s,.05,{x:820,y:245});
  assert.deepEqual(s.nearest,{x:800,y:265});
  assert.ok(Math.abs(s.distance-Math.sqrt(800))<1e-8);
  assert.equal(s.onRoute,false);
  updateRouteChallenge(s,.05,{x:120,y:400});
  assert.deepEqual(s.nearest,{x:150,y:400});assert.equal(s.distance,30);assert.equal(s.onRoute,false);
});

test('exploration lanes reach sampling, sealing, report, charger, exit and optional fact branches',()=>{
  const s=createRouteChallenge('explore','extreme');
  for(const p of [{x:280,y:180},{x:700,y:180},{x:730,y:280},{x:730,y:365},{x:730,y:405},
    {x:485,y:405},{x:485,y:320},{x:150,y:405},{x:485,y:450},{x:850,y:450},{x:110,y:190}]){
    updateRouteChallenge(s,.05,p);assert.equal(s.onRoute,true);assert.equal(s.distance,0);
  }
  updateRouteChallenge(s,.05,{x:500,y:290});assert.equal(s.onRoute,false);
});

test('higher difficulty narrows the actual allowed lane while retaining both cargo spawns',()=>{
  for(const [difficulty,near,far]of [['normal',true,true],['hard',true,false],['extreme',false,false]]){
    const s=createRouteChallenge('surface',difficulty);
    updateRouteChallenge(s,.05,{x:500,y:445});assert.equal(s.onRoute,near);
    updateRouteChallenge(s,.05,{x:500,y:451});assert.equal(s.onRoute,far);
    updateRouteChallenge(s,.05,{x:630,y:400});assert.equal(s.onRoute,true,'inclusive 20px Extreme boundary');
  }
});

test('the first short drift is forgiven, then a warning precedes every section reset',()=>{
  for(const [difficulty,grace]of [['normal',5],['hard',3],['extreme',1.7]]){
    const s=createRouteChallenge('surface',difficulty);
    advance(s,.15);assert.equal(s.warning,false);assert.equal(s.resetRequested,false);
    advance(s,.05);assert.equal(s.warning,true);assert.equal(s.resetRequested,false);
    assert.match(s.message,/return.*lane/i);
    advance(s,grace-.25);assert.equal(s.resetRequested,false);
    advance(s,.05);assert.equal(s.resetRequested,true);
    assert.equal(s.status,'restart');assert.equal(s.progress,1);
    assert.ok(s.outsideTime<=grace);
    const snapshot=JSON.stringify(s);advance(s,20,inside);assert.equal(JSON.stringify(s),snapshot,'one latched request per section');
  }
});

test('returning to the clean lane reduces accumulated boot status and clears the warning',()=>{
  const s=createRouteChallenge('surface','normal');
  advance(s,1);assert.equal(s.warning,true);
  advance(s,.2,inside);
  assert.ok(Math.abs(s.outsideTime-.6)<1e-9);assert.equal(s.status,'recovering');
  advance(s,.5,inside);
  assert.equal(s.outsideTime,0);assert.equal(s.warning,false);assert.equal(s.resetRequested,false);assert.equal(s.status,'clear');
  advance(s,.1);assert.equal(s.warning,false,'old warning does not survive a fully cleared return');
});

test('parent pause, reading and planning disable every timer and invalid inputs cannot advance hazards',()=>{
  const s=createRouteChallenge('explore','hard');advance(s,.5,{x:400,y:290});
  const snapshot=JSON.stringify(s);
  advance(s,30,{x:400,y:290},{active:false});assert.equal(JSON.stringify(s),snapshot);
  for(const dt of [undefined,0,-1,NaN,Infinity,-Infinity]){
    updateRouteChallenge(s,dt,{x:400,y:290});assert.equal(JSON.stringify(s),snapshot);
  }
  for(const player of [undefined,null,{x:NaN,y:200},{x:400,y:Infinity},{x:Number.MAX_VALUE,y:Number.MAX_VALUE}]){
    updateRouteChallenge(s,.05,player);assert.equal(JSON.stringify(s),snapshot);
  }
  const gap=createRouteChallenge('surface','extreme');updateRouteChallenge(gap,3600,outside);
  assert.ok(gap.outsideTime<=.05);assert.equal(gap.warning,false);assert.equal(gap.resetRequested,false);
});

test('plain JSON restoration is deterministic and a fresh local retry clears only this route state',()=>{
  const a=createRouteChallenge('surface','hard');advance(a,.6);
  const b=JSON.parse(JSON.stringify(a));
  for(const s of [a,b]){advance(s,.2,inside);advance(s,3);}
  assert.deepEqual(a,b);assert.equal(a.resetRequested,true);
  const fresh=createRouteChallenge('surface','hard');
  assert.equal(fresh.resetRequested,false);assert.equal(fresh.outsideTime,0);assert.equal(fresh.warning,false);
  assert.deepEqual(fresh.segments,a.segments);
  assert.equal('resources' in fresh,false);assert.equal('dose' in fresh,false);assert.equal('crewHealth' in fresh,false);
});

test('unsupported phases remain inert and unknown difficulty defaults to the forgiving lane',()=>{
  for(const phase of ['descent','ice','radiation','return','complete']){
    const s=createRouteChallenge(phase,'extreme'),snapshot=JSON.stringify(s);
    advance(s,20);assert.equal(JSON.stringify(s),snapshot);assert.equal(s.enabled,false);assert.equal(s.resetRequested,false);
  }
  const fallback=createRouteChallenge('surface','unknown');updateRouteChallenge(fallback,.05,{x:500,y:451});
  assert.equal(fallback.onRoute,true);assert.equal(fallback.difficulty,'normal');
  const empty=createRouteChallenge();assert.deepEqual(JSON.parse(JSON.stringify(empty)),empty);
});

test('drawing warnings and inactive lanes never mutates challenge state or serializable graph data',()=>{
  const context=new Proxy({measureText:()=>({width:130})},{get:(o,k)=>o[k]??(()=>{})});
  for(const phase of ['surface','explore','ice']){
    const s=createRouteChallenge(phase,'extreme');advance(s,.4);
    const before=JSON.stringify(s);drawRouteChallenge(context,s,3);drawRouteChallenge(context,s,4);
    assert.equal(JSON.stringify(s),before);
  }
});

test('the small boot ring fills with accumulated status so grace feedback is visible before restart',()=>{
  const arcs=[],context=new Proxy({arc:(x,y,r,start,end)=>arcs.push({r,start,end}),measureText:()=>({width:130})},{get:(o,k)=>o[k]??(()=>{})});
  const s=createRouteChallenge('surface','normal');advance(s,1);
  drawRouteChallenge(context,s,0);
  const partial=arcs.find(a=>a.r===22&&a.end-a.start<Math.PI*2-1e-8);
  assert.ok(partial,'warning needs a partial progress arc around the boots');
  assert.ok(Math.abs(partial.end-partial.start-Math.PI*2*.2)<1e-8);
  arcs.length=0;advance(s,1);drawRouteChallenge(context,s,0);
  const later=arcs.find(a=>a.r===22&&a.end-a.start<Math.PI*2-1e-8);
  assert.ok(later.end-later.start>partial.end-partial.start);
});
