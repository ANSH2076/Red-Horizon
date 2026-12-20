import test from 'node:test';
import assert from 'node:assert/strict';
import {createSolar,actSolar,updateSolar} from './solar.js';
import {createReturnState,interactReturn,updateReturn,RETURN_OBJECTS} from './members/stage8/campaign/final.js';
function step(c,input={},n=1){for(let i=0;i<n;i++)updateSolar(c,.05,input);}
function ready(){const c=createSolar();for(const id of ['clue:dust','clue:output','diagnose','all-clear','start'])actSolar(c,id);return c;}
function go(c,x,y){for(let i=0;i<1000;i++){const p=c.view.position;if(p.x===x&&p.y===y)return;step(c,{left:p.x>x,right:p.x<x,up:p.x===x&&p.y>y,down:p.x===x&&p.y<y});}assert.fail('Unreachable connector');}
function press(c){step(c,{interact:true,use:true});step(c);}
test('isolated solar repair requires grabbing and physically guiding a plug, with no shape board',()=>{
 const c=ready();go(c,2,1);press(c);assert.equal(c.view.repair.kind,'plug');const stock=structuredClone(c.resources),air=c.suitOxygen;
 step(c,{},100);assert.equal(c.view.repairedCount,0);assert.deepEqual(c.resources,stock);assert.equal(c.suitOxygen,air);
 press(c);assert.equal(c.view.repair.held,true);
 for(let i=0;i<1000&&c.view.repair;i++){const b=c.view.repair;step(c,{right:b.plug.x<b.socket.x-3,left:b.plug.x>b.socket.x+3,up:b.plug.y>b.socket.y+3,down:b.plug.y<b.socket.y-3});}
 assert.equal(c.view.repairedCount,1);assert.equal(c.view.repair,null);assert.deepEqual(c.resources,stock);
});
test('clicking the socket cannot teleport an unheld plug; a grabbed plug travels and snaps',()=>{
 const c=ready();go(c,2,1);press(c);const b=c.view.repair;
 step(c,{pointer:{...b.socket,pressed:true}});step(c);assert.equal(c.view.repairedCount,0);assert.equal(c.view.repair.held,false);
 step(c,{pointer:{...b.plug,pressed:true}});step(c);step(c,{pointer:{...b.socket,pressed:true}});assert.ok(c.view.repair,'Plug must travel instead of instantly solving');step(c,{},80);assert.equal(c.view.repairedCount,1);
 const saved=JSON.parse(JSON.stringify(c));go(saved,4,3);press(saved);press(saved);step(saved,{pointer:{...saved.view.repair.socket,pressed:true}});step(saved,{},80);assert.equal(saved.view.repairedCount,2);
});
test('cruise skip is guarded and natural cruise finishes in nine seconds without touching supplies',()=>{
 const pre=createReturnState();const before=JSON.stringify(pre.resources);updateReturn(pre,.05,{interact:true,skip:true,pointer:{pressed:true}});assert.equal(pre.phase,'preflight');assert.equal(JSON.stringify(pre.resources),before);
 for(const input of [{interact:true},{skip:true},{pointer:{pressed:true}}]){
  const s=createReturnState({}, {returnLaunched:true});const resources=structuredClone(s.resources);updateReturn(s,.05,input);assert.equal(s.phase,'arrived');assert.equal(s.complete,true);assert.deepEqual(s.resources,resources);
 }
 const natural=createReturnState({}, {returnLaunched:true});for(let i=0;i<181;i++)updateReturn(natural,.05,{});assert.equal(natural.phase,'arrived');
});
test('preparation processes expose finite progress and emit one success cue',()=>{
 for(const [kind,resources]of [['weather',{}],['supplies',{water:0,power:0}],['crew',{}]]){
  const s=createReturnState(resources);interactReturn(s,RETURN_OBJECTS[kind]);assert.equal(s.process.kind,kind);updateReturn(s,.05,{});assert.ok(s.process.progress>0&&s.process.progress<1);
  const frozen=JSON.stringify(s);s.paused=true;updateReturn(s,.05,{skip:true});s.paused=false;assert.equal(JSON.stringify(s),frozen);
  for(let i=0;i<500&&s.process;i++)updateReturn(s,.05,{});assert.equal(s.process,null);assert.equal(s.lastCompletedProcess.kind,kind);assert.ok(Number.isFinite(s.lastCompletedProcess.time));
 }
});
