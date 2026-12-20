import {drawGreenhouse,drawSolar} from './member-draw.js';
import {drawDemo} from './stage5-challenge-draw.js';
import {drawIce} from './members/ice/ice-draw.js';
import {drawExplore} from './members/stage8/campaign/explore-draw.js';
import {drawReturn} from './members/stage8/campaign/final-draw.js';
import {drawRadiation} from './radiation-draw.js';
import {drawRouteChallenge} from './route-challenge-draw.js';
import {drawMissionRoom} from './room-art.js';
import {CREW_ROSTER,drawCrewPortrait,crewExpression} from './crew.js';
import {drawHomecoming} from './homecoming-draw.js';

const PALETTE={ink:'#242633',wall:'#44485b',floor:'#313747',cream:'#f6dfbb',cyan:'#91d6ce',orange:'#f0b079',red:'#ed8b79',purple:'#b59bd8'};
const text=(c,t,x,y,size=19,color=PALETTE.cream,align='center')=>{c.font=`600 ${size}px 'Nunito', sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y);};
function panel(c,x,y,w,h,color=PALETTE.wall){c.fillStyle=color;c.fillRect(x,y,w,h);c.strokeStyle='#697084';c.lineWidth=2;c.strokeRect(x+.5,y+.5,w,h);}
function astronaut(c,p,time=0,color='#e5d6bc'){
  const walk=(Math.abs(p.vx||0)+Math.abs(p.vy||0))>1?Math.sin(time*11)*3:0;
  c.fillStyle='#11172388';c.beginPath();c.ellipse(p.x,p.y+4,19,6,0,0,Math.PI*2);c.fill();
  panel(c,p.x-18,p.y-38,10,26,'#758596');c.fillStyle='#717b91';c.fillRect(p.x-12,p.y-10,8,11+walk);c.fillRect(p.x+4,p.y-10,8,11-walk);
  c.fillStyle=color;c.beginPath();c.roundRect(p.x-15,p.y-40,30,34,10);c.fill();
  c.fillStyle='#3a4b63';c.beginPath();c.roundRect(p.x-13+(p.facing||1)*2,p.y-38,26,15,7);c.fill();c.fillStyle='#a2d8df';c.fillRect(p.x-8,p.y-36,14,3);
  c.fillStyle='#d89a70';c.fillRect(p.x-7,p.y-17,14,5);
}
function generic(c,s,time){
  drawMissionRoom(c,s,time);
  astronaut(c,s.player,time);
}
function companion(c,s,id,x,y,time){
 const crew=CREW_ROSTER.find(person=>person.id===id);if(!crew)return;
 astronaut(c,{x,y,facing:-1,vx:0,vy:0},time,crew.suit);
 drawCrewPortrait(c,id,x-13,y-44,26,crewExpression(s));
 if(Math.hypot(s.player.x-x,s.player.y-y)<100)text(c,crew.name,x,y+24,16,'#dce5d7');
}
function journey(c,s,time){
  c.fillStyle='#111c31';c.fillRect(0,0,960,540);
  for(let i=0;i<72;i++){c.fillStyle=i%3?'#a5bbd5':'#f6dfbb';c.fillRect((i*137+29)%960,(i*83+41)%540,i%7?1:2,i%7?1:2);}
  const progress=Math.min(1,s.phaseTime/15);
  const marsX=180-progress*380;c.fillStyle='#bd765b';c.beginPath();c.arc(marsX,420+progress*80,140,0,Math.PI*2);c.fill();
  const earthX=1090-progress*360,earthY=170;c.fillStyle='#487caa';c.beginPath();c.arc(earthX,earthY,90,0,Math.PI*2);c.fill();
  c.fillStyle='#82b395';c.beginPath();c.ellipse(earthX-15,earthY-14,25,56,-.5,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(earthX+34,earthY+35,17,25,.3,0,Math.PI*2);c.fill();
  const x=360+progress*250,y=350-progress*140;panel(c,x-26,y-12,52,24,'#e6d4bd');panel(c,x-15,y-9,19,10,'#598b9f');c.fillStyle=PALETTE.orange;c.beginPath();c.moveTo(x-27,y-8);c.lineTo(x-50-Math.sin(time*15)*6,y);c.lineTo(x-27,y+8);c.fill();
  text(c,progress<.3?'Goodbye, red home.':progress<.7?'A long journey, shortened for our story.':'Hello, blue home.',480,440,29);
  text(c,'The real trip takes months. Your choices travel with the crew.',480,480,18,'#bdd0df');
}
export function drawCampaign(c,s,time=0){
  if(s.phase==='homecoming'){drawHomecoming(c,s.homecoming,s.homecoming.time,{reducedMotion:s.reducedMotion===true});return true;}
  if(s.phase==='greenhouse'){drawGreenhouse(c,s.chapter,time);return true;}
  if(s.phase==='solar'){drawSolar(c,s.chapter,time);return true;}
  if(s.phase==='radiation'){drawRadiation(c,s.chapter,time,{reducedMotion:s.reducedMotion===true});astronaut(c,s.player,time);return true;}
  if(s.phase==='leak'){
    c.fillStyle='#131d29';c.fillRect(0,0,960,540);
    c.save();c.beginPath();c.rect(0,86,960,454);c.clip();drawDemo(c,s.leak,s.player,s.leak.time);c.restore();
    const l=s.leak,value=!l.leakSealed||!l.pressureRestored?l.pressure:l.oxygen<76?l.oxygen:l.temperature;
    const label=!l.leakSealed||!l.pressureRestored?'CABIN AIR':l.oxygen<76?'OXYGEN':'WARMTH';
    text(c,label,455,35,17);c.fillStyle='#233c49';c.fillRect(340,51,230,8);c.fillStyle=label==='WARMTH'?'#e9b18a':'#8ed0ce';c.fillRect(340,51,230*value/100,8);
    astronaut(c,s.player,time);
    if(s.leak.patchCarried){panel(c,s.player.x+12,s.player.y-17,16,12,'#dbb99c');text(c,'+',s.player.x+20,s.player.y-11,11,'#845c4e');}
    return true;
  }
  if(s.phase==='ice'){
    if(s.chapter.drillOpen){drawIce(c,s.chapter,s.player,time);return true;}
    c.fillStyle='#13232f';c.fillRect(0,0,960,540);
    c.save();c.beginPath();c.rect(0,107,960,433);c.clip();drawIce(c,s.chapter,s.player,time);c.restore();
    const r=s.chapter.resources,meters=[['POWER',r.power,32],['ICE',r.ice,12],['WATER',r.water,12],['CREW',s.chapter.crewReserve,3],['O₂',r.oxygen,8]];
    meters.forEach(([label,value,max],i)=>{const x=315+i*91;text(c,label,x,31,15,'#cde1d7');text(c,`${Math.floor(value+1e-8)} / ${max}`,x,55,18);c.fillStyle='#294452';c.fillRect(x-33,66,66,6);c.fillStyle='#8ad2c7';c.fillRect(x-33,66,66*Math.min(1,value/max),6);});
    companion(c,s,'ari',350,400,time);astronaut(c,s.player,time);return true;
  }
  if(s.phase==='explore'){drawExplore(c,s.chapter,s.player,time,s.reducedMotion===true);if(!s.chapter.needsDroneControls){if(s.routeChallenge)drawRouteChallenge(c,s.routeChallenge,time);astronaut(c,s.player,time);}return true;}
  if(s.phase==='return'||s.phase==='complete'){
    drawReturn(c,s.chapter,s.player,time);if(s.chapter.phase==='preflight')astronaut(c,s.player,time);return true;
  }
  if(['circuit','garden','comms'].includes(s.phase)){generic(c,s,time);return true;}
  if(s.phase==='takeoff'||s.phase==='complete'){journey(c,s,time);return true;}
  return false;
}
