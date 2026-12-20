import test from 'node:test';
import assert from 'node:assert/strict';
import {createStationChallenge,updateStationChallenge,drawStationChallenge} from './station-challenges.js';
import {Game} from './engine.js';
import {enterChapter} from './campaign.js';
import {drawCampaign} from './campaign-draw.js';
import * as roomArt from './room-art.js';
const click=(c,x,y)=>updateStationChallenge(c,.016,{pointer:{x,y,pressed:true}});
function solve(c){
 if(c.kind==='inverter'){click(c,300+c.faultBranch*180,270);click(c,480,452);}
 if(c.kind==='cables')for(let i=0;i<3;i++){click(c,280,190+i*100);click(c,680,190+c.order.indexOf(i)*100);}
 if(c.kind==='filter')for(let i=0;i<3;i++){click(c,300+i*180,385-c.targets[i]*45);click(c,300+i*180,452);}
 if(c.kind==='seal')for(const p of c.points)click(c,p.x,p.y);
 if(c.kind==='signal'){click(c,c.target.x,c.target.y);while(c.channel!==c.targetChannel)updateStationChallenge(c,.016,{interact:true});for(let i=0;i<60;i++)updateStationChallenge(c,.016,{});}
 if(c.kind==='inverter'){click(c,300+c.faultBranch*180,270);click(c,480,452);}
 if(c.kind==='meal')for(let i=0;i<3;i++)click(c,300+i*180,320);
 if(c.kind==='grow'){for(const x of [320,480,640])click(c,x,330);click(c,480,170);for(let i=0;i<60;i++)updateStationChallenge(c,.05,{});}
}
test('idle, arbitrary E presses and invalid pointers cannot solve a task',()=>{
 for(const kind of ['cables','filter','seal','signal']){
  const c=createStationChallenge(kind);
  for(let i=0;i<300;i++)updateStationChallenge(c,.05,{interact:i%2===0,pointer:{x:NaN,y:Infinity,pressed:true}});
  assert.equal(c.completed,false,kind);
 }
});
test('wrong leads and unaligned catches do not count as repairs',()=>{
 const cables=createStationChallenge('cables');click(cables,280,190);click(cables,680,190);
 assert.equal(cables.progress,0);assert.equal(cables.mistakes,1);solve(cables);assert.equal(cables.completed,true);
 const filter=createStationChallenge('filter');click(filter,300,452);assert.equal(filter.progress,0);assert.equal(filter.mistakes,1);solve(filter);assert.equal(filter.completed,true);
});
test('each physical task completes through input, survives JSON and freezes when paused',()=>{
 for(const kind of ['cables','filter','seal','signal','inverter','meal','grow']){
  let c=createStationChallenge(kind);c.paused=true;const before=JSON.stringify(c);updateStationChallenge(c,.05,{interact:true,right:true});assert.equal(JSON.stringify(c),before);
  c=JSON.parse(before);c.paused=false;solve(c);assert.equal(c.completed,true,kind);assert.equal(c.progress,1);const done=JSON.stringify(c);updateStationChallenge(c,.05,{interact:true});assert.equal(JSON.stringify(c),done);
 }
});
test('a seal requires every section in order, and a radio needs both aim and channel',()=>{
 const seal=createStationChallenge('seal',{difficulty:'hard'});click(seal,seal.points[4].x,seal.points[4].y);assert.equal(seal.progress,0);solve(seal);assert.equal(seal.completedSteps.length,5);
 const radio=createStationChallenge('signal');click(radio,radio.target.x,radio.target.y);for(let i=0;i<120;i++)updateStationChallenge(radio,.016,{});assert.equal(radio.completed,false);
 solve(radio);assert.equal(radio.completed,true);
});
test('inverter materials are committed once after successful work, with the room frozen during work',()=>{
 const g=new Game();enterChapter(g,'circuit');g.state.story={id:'circuit:plan',choices:[{id:'replace'}]};const before=structuredClone(g.state.mission.resources);
 g.chooseStory('replace');assert.deepEqual(g.state.mission.resources,before);assert.equal(g.state.chapter.fixed,false);const time=g.state.time;
 for(let i=0;i<100;i++)g.update(.05,{});assert.equal(g.state.time,time);assert.equal(g.state.chapter.fixed,false);
 solve(g.state.stationChallenge);g.update(.016,{});assert.equal(g.state.chapter.fixed,true);assert.equal(g.state.mission.resources.spareParts,before.spareParts-1);assert.equal(g.state.mission.resources.power,before.power-3);
 for(let i=0;i<20;i++)g.update(.016,{interact:true});assert.equal(g.state.mission.resources.spareParts,before.spareParts-1);
});
test('real canvas draws all seven distinct close-ups without mutating their state',async()=>{
 const {createCanvas}=await import('/tmp/aditya-ice-canvas/node_modules/@napi-rs/canvas/index.js');
 const canvas=createCanvas(960,540),ctx=canvas.getContext('2d');
 for(const kind of ['cables','filter','seal','signal','inverter','meal','grow']){const c=createStationChallenge(kind),before=JSON.stringify(c);drawStationChallenge(ctx,c);assert.equal(JSON.stringify(c),before);assert.ok(canvas.toBuffer('image/png').length>10000);}
});

test('Normal filter tabs latch when aligned, and continuous seal strokes or arrows reach the final section',()=>{
 const filter=createStationChallenge('filter');filter.values=[...filter.targets];updateStationChallenge(filter,.016);assert.equal(filter.completed,true);
 const seal=createStationChallenge('seal');assert.equal(seal.points.length,3);
 updateStationChallenge(seal,.016,{pointer:{...seal.points[0],held:true}});
 updateStationChallenge(seal,.016,{pointer:{...seal.points.at(-1),held:true}});
 assert.equal(seal.completed,true,'A held brush must paint the whole swept seam, including its last point');
 const keyboard=createStationChallenge('seal');
 for(let n=0;n<1200&&!keyboard.completed;n++){
  const p=keyboard.points[keyboard.completedSteps.length],dx=p.x-keyboard.cursor.x,dy=p.y-keyboard.cursor.y;
  updateStationChallenge(keyboard,.016,{left:dx< -4,right:dx>4,up:dy< -4,down:dy>4});
 }
 assert.equal(keyboard.completed,true,'Arrow movement should paint without a separate E press');
 assert.equal(createStationChallenge('seal',{difficulty:'extreme'}).points.length,5);
});

test('later stations isolate a faulty branch and serve real crew trays without shape matching',()=>{
 const inverter=createStationChallenge('inverter',{seed:1});
 click(inverter,300+((inverter.faultBranch+1)%3)*180,270);assert.equal(inverter.isolated,false);
 click(inverter,300+inverter.faultBranch*180,270);assert.equal(inverter.isolated,true);assert.equal(inverter.completed,false);
 updateStationChallenge(inverter,.016,{interact:true});assert.equal(inverter.completed,true);assert.equal(inverter.busClosed,true);
 const meal=createStationChallenge('meal');click(meal,300,320);click(meal,300,320);assert.equal(meal.progress,1/3);
 updateStationChallenge(meal,.016,{interact:true});updateStationChallenge(meal,.016,{interact:true});
 assert.equal(meal.completed,true);assert.deepEqual(meal.served,[true,true,true]);
});

test('grow station needs watering and a centred lamp before its visible growth payoff',()=>{
 for(const keyboard of [false,true]){
  const grow=createStationChallenge('grow');for(let i=0;i<80;i++)updateStationChallenge(grow,.05,{});
  assert.equal(grow.plantGrowth,0);
  for(const x of [320,480,640])keyboard?updateStationChallenge(grow,.016,{interact:true}):click(grow,x,330);
  assert.equal(grow.phase,'light');assert.equal(grow.plantGrowth,0);
  if(keyboard)for(let i=0;i<30;i++)updateStationChallenge(grow,.05,{right:true});else click(grow,480,170);
  for(let i=0;i<60;i++)updateStationChallenge(grow,.05,{});
  assert.equal(grow.completed,true);assert.equal(grow.plantGrowth,1);assert.deepEqual(grow.watered,[true,true,true]);
 }
});

test('room art draws each named crew member once and animates only an actual pending Earth reply',async()=>{
 const {createCanvas}=await import('/tmp/aditya-ice-canvas/node_modules/@napi-rs/canvas/index.js');
 for(const phase of ['circuit','garden','comms']){
  const ctx=createCanvas(960,540).getContext('2d'),labels=[];
  const spy=new Proxy(ctx,{get(target,key){if(key==='fillText')return(value,...args)=>{labels.push(String(value));return target.fillText(value,...args);};const value=Reflect.get(target,key);return typeof value==='function'?value.bind(target):value;},set(target,key,value){target[key]=value;return true;}});
  drawCampaign(spy,{phase,chapter:{},mission:{flags:{}},player:{x:620,y:300}},0);
  for(const name of ['Jack','Emma','Chloe','Noah'])assert.ok(labels.filter(label=>label===name).length<=1,`${phase} repeats ${name}`);
 }
 assert.equal(typeof roomArt.replyProgress,'function');
 const state={phase:'circuit',chapter:{sent:true,replyReady:false,wait:6,requiredWaitSeconds:12}};
 assert.equal(roomArt.replyProgress(state),.5);state.chapter.wait=9;assert.equal(roomArt.replyProgress(state),.75);
 state.chapter.replyReady=true;assert.equal(roomArt.replyProgress(state),null);
});
