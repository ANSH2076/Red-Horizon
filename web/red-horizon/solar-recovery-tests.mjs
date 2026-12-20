import test from 'node:test';
import assert from 'node:assert/strict';
import {createSolar,actSolar,updateSolar,retrySolar,SOLAR_CONFIG} from './solar.js';
const step = (c,input={},n=1) => {for(let i=0;i<n;i++)updateSolar(c,.05,input);};
const press = c => {step(c);step(c,{interact:true,use:true});step(c);};
function ready(){const c=createSolar({oxygen:100,battery:80});for(const id of ['clue:dust','clue:output','diagnose','all-clear','start'])assert.equal(actSolar(c,id).ok,true,id);return c;}
function go(c,x,y){
 for(let i=0;i<1000;i++){
  const p=c.view.position;if(p.x===x&&p.y===y)return;
  const queue=[{x:p.x,y:p.y,first:null}],seen=new Set([`${p.x},${p.y}`]);let next;
  for(let at=0;at<queue.length&&!next;at++)for(const [dx,dy]of[[1,0],[0,1],[-1,0],[0,-1]]){
   const q={x:queue[at].x+dx,y:queue[at].y+dy},key=`${q.x},${q.y}`;
   if(seen.has(key)||q.x<0||q.x>=7||q.y<0||q.y>=5||Math.abs(q.x)+Math.abs(q.y-2)>c.view.tetherLength||q.x===0&&q.y===2&&!(x===0&&y===2))continue;
   const first=queue[at].first||{dx,dy};if(q.x===x&&q.y===y){next=first;break;}seen.add(key);queue.push({...q,first});
  }
  assert.ok(next,`No route to ${x},${y}`);step(c,{left:next.dx<0,right:next.dx>0,up:next.dy<0,down:next.dy>0});
 }
 assert.fail(`Route blocked to ${x},${y}`);
}
function click(c,point){step(c,{pointer:{x:point.x,y:point.y,pressed:true}});step(c);}
function finishConnector(c,keyboard=false){
 assert.equal(c.view.repair?.kind,'plug');
 if(!c.view.repair.held){if(keyboard)press(c);else click(c,c.view.repair.plug);}
 if(!keyboard)click(c,c.view.repair.socket);
 for(let i=0;i<100&&c.view.repair;i++){
  const board=c.view.repair,dx=board.socket.x-board.plug.x,dy=board.socket.y-board.plug.y;
  step(c,keyboard?{left:dx < -5,right:dx > 5,up:dy < -5,down:dy > 5}:{});
 }
 assert.equal(c.view.repair,null,'The grabbed plug must physically reach its socket within five seconds');
}
function awaitReturn(c){for(let i=0;i<1000&&c.view.phase!=='result';i++)step(c);assert.equal(c.view.phase,'result','The tether return must finish within fifty seconds');}
test('the sheltered crew must read a simulated gust all-clear before EVA',()=>{
 const c=createSolar();for(const id of ['clue:dust','clue:output','diagnose'])assert.equal(actSolar(c,id).ok,true);
 assert.equal(actSolar(c,'start').ok,false);assert.equal(actSolar(c,'all-clear').ok,true);assert.equal(actSolar(c,'start').ok,true);assert.equal(c.flags.solarEvaAllClear,true);
});
test('moving along panels clears dust immediately without E or waiting',()=>{
 const c=ready();go(c,1,2);assert.equal(c.view.cleaned,1);assert.equal(c.view.tiles.find(t=>t.x===1&&t.y===2).progress,1);assert.equal(c.brushing,false);go(c,2,2);assert.equal(c.view.cleaned,2);
});
test('connectors need physical plug reinsertion; wrong grabs correct safely and board freezes suit supply',()=>{
 const c=ready();go(c,2,1);press(c);assert.equal(c.view.repair?.kind,'plug');const before=structuredClone(c.resources),air=c.suitOxygen,plug=structuredClone(c.view.repair.plug);
 click(c,c.view.repair.socket);assert.equal(c.view.repairedCount,0);assert.equal(c.view.repair.held,false);assert.match(c.view.repair.message,/grab.*plug first/i);
 step(c,{interact:true,use:true},200);assert.equal(c.view.repair.held,true,'The first E edge grabs the plug');assert.deepEqual(c.view.repair.plug,plug,'Held E does not move the plug');assert.equal(c.view.repairedCount,0);assert.deepEqual(c.resources,before);assert.equal(c.suitOxygen,air);
 finishConnector(c,true);assert.equal(c.view.repairedCount,1);go(c,4,3);press(c);finishConnector(c,true);assert.equal(c.view.repairedCount,2);assert.equal(c.flags.solarConnectorsRepaired,true);
});
test('pointer grab and socket target move the actual plug and do not charge repeated clicks',()=>{
 const c=ready();go(c,2,1);press(c);const before=structuredClone(c.resources),air=c.suitOxygen;
 click(c,c.view.repair.plug);assert.equal(c.view.repair.held,true);click(c,c.view.repair.socket);assert.equal(c.view.repairedCount,0,'A socket click starts travel instead of instant repair');
 assert.ok(c.view.repair.plug.x>320&&c.view.repair.plug.x<650,'The plug moves continuously toward the target');finishConnector(c);assert.equal(c.view.repairedCount,1);
 for(let i=0;i<3;i++)click(c,{x:650,y:260});assert.equal(c.view.repairedCount,1);assert.deepEqual(c.resources,before);assert.ok(c.suitOxygen<=air,'Normal suit use resumes after the close-up');
});
test('JSON keeps a grabbed plug position; safe return/retry preserves completed plugs, cleaned tiles and bounded costs',()=>{
 let c=ready();go(c,2,1);press(c);click(c,c.view.repair.plug);step(c,{right:true},4);const partial=structuredClone(c.view.repair);c=JSON.parse(JSON.stringify(c));step(c);
 assert.deepEqual(c.view.repair,partial,'JSON restoration preserves the held plug and physical position');finishConnector(c);assert.equal(c.view.repairedCount,1);
 go(c,4,3);press(c);click(c,c.view.repair.plug);step(c,{right:true},4);assert.equal(c.view.repairedCount,1,'An unfinished second plug stays unfinished');
 const oxygen=c.resources.oxygen;assert.equal(retrySolar(c).ok,true);awaitReturn(c);assert.equal(c.view.connectors[0].repaired,true);assert.equal(c.view.connectors[1].repaired,false);assert.equal(c.flags.powerShortagePending,true);const cleaned=c.view.cleaned;
 assert.equal(retrySolar(c).ok,true);assert.equal(c.view.cleaned,cleaned);assert.equal(c.resources.oxygen,oxygen-SOLAR_CONFIG.effects.retryCost.oxygen-SOLAR_CONFIG.effects.departureCost.oxygen);assert.equal(c.view.repairedCount,1);
 go(c,4,3);press(c);assert.equal(c.view.repair.held,false,'A new outing requires grabbing the unfinished plug again');finishConnector(c);assert.equal(c.view.repairedCount,2);
 c.paused=true;const frozen=JSON.stringify(c);step(c,{right:true,interact:true},20);assert.equal(JSON.stringify(c),frozen);assert.ok(Object.values(c.resources).every(n=>n>=0&&n<=100));
});
test('clearing and reconnecting the whole array restores full output; partial safe returns remain playable',()=>{
 const c=ready();for(const site of SOLAR_CONFIG.hardware.connectors){go(c,site.x,site.y);press(c);finishConnector(c);}for(const tile of [...c.view.tiles])go(c,tile.x,tile.y);actSolar(c,'return');awaitReturn(c);assert.equal(c.solarEfficiency,100);assert.equal(c.view.outcome,'success');assert.equal(c.flags.powerShortagePending,false);assert.equal(actSolar(c,'accept').ok,true);
 const partial=ready();actSolar(partial,'return');assert.equal(partial.view.phase,'result');assert.equal(partial.flags.powerShortagePending,true);assert.equal(actSolar(partial,'accept').ok,true);
});
