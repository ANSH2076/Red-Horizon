import {drawDrill} from './pocket-driller-draw.js';
import {ICE_OBJECTS} from './ice.js';

// World/equipment only. Parent draws the original astronaut, E prompt and captions.
export function drawIce(ctx,s,player,time=s.time) {
  if(s.drillOpen){drawDrill(ctx,s.driller,time);return;}
  const c=ctx, r=s.resources, active=s.activeTask;
  const box=(x,y,w,h,color,radius=8,stroke=null)=>{
    c.beginPath();c.roundRect(x,y,w,h,radius);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
  };
  const line=(pts,color,width=2)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  const text=(t,x,y,size=16,color='#e8e5da',align='center')=>{c.font=`600 ${size}px 'Nunito', sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(t,x,y);};
  const circle=(x,y,radius,color)=>{c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fillStyle=color;c.fill();};
  const bar=(x,y,w,n,max,color)=>{box(x,y,w,6,'#152a32',3);if(n>0)box(x,y,w*Math.min(1,n/max),6,color,3);};
  const running=(id,x,y)=>{
    if(active!==id)return;
    box(x-48,y,96,24,'#1c514c',8,'#80dcb8');text('RUNNING',x,y+17,12,'#c3ffe2');
    bar(x-36,y+29,72,s.progress,1,'#a2efce');
  };
  c.save();
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#292e3b');sky.addColorStop(.28,'#8e655d');sky.addColorStop(1,'#583e39');
  c.fillStyle=sky;c.fillRect(0,0,960,540);
  circle(865,133,28,'#f5c38b');
  c.fillStyle='#604d50';c.beginPath();c.moveTo(0,175);c.lineTo(100,122);c.lineTo(180,155);c.lineTo(345,118);c.lineTo(480,162);c.lineTo(640,130);c.lineTo(810,165);c.lineTo(960,118);c.lineTo(960,540);c.lineTo(0,540);c.fill();
  c.fillStyle='#916552';c.beginPath();c.moveTo(0,200);c.quadraticCurveTo(300,146,540,200);c.quadraticCurveTo(760,225,960,170);c.lineTo(960,540);c.lineTo(0,540);c.fill();
  // Marked work area. No collision geometry; the host's movement bounds remain usable.
  box(65,155,830,348,'#735b50',35,'#bd9170');
  box(79,168,802,320,'#866b58',25);
  for(let i=0;i<65;i++){
    const x=92+(i*137)%772,y=181+(i*53)%287;
    c.fillStyle=i%3?'#523f3a35':'#e2b28835';c.fillRect(x,y,3+i%4,2);
  }
  // A quiet pipe network ties the three machines together.
  line([[240,220],[355,220],[355,330],[480,330],[610,330],[610,220],[730,220]],'#263c42',12);
  line([[240,220],[355,220],[355,330],[480,330],[610,330],[610,220],[730,220]],'#9cb5b5',4);
  line([[480,330],[355,330],[355,400],[240,400]],'#263c42',10);
  line([[480,330],[355,330],[355,400],[240,400]],'#7fb7c8',3);
  // Ice trench: exposed material is a fictional surveyed work site, not a NASA map pixel.
  box(165,194,150,74,'#3b3b40',22,'#aebbc2');
  box(177,207,126,49,'#88b3c1',18);
  for(let i=0;i<4;i++)line([[188+i*27,214],[198+i*27,242]],'#dbedf0',2);
  box(205,174,70,39,'#213442',9,'#a4b2b2');
  box(221,158,38,24,'#d7b77d',5);circle(240,184,10,'#536573');
  const spin=active==='drill'?Math.sin(time*18)*7:0;
  line([[240,199],[240,239]],'#dce6df',10);
  for(let i=0;i<4;i++)line([[231,206+i*8+spin*.25],[249,211+i*8+spin*.25]],'#566c79',3);
  circle(272,182,5,active==='drill'?'#a0f4c6':'#8b9c9c');
  text('DRILL',240,151,17);text('Power → ice',240,292,14,'#f6e1bb');running('drill',240,302);
  // Sealed melter and filter. Ice feed on left, clean storage on right.
  box(418,284,124,70,'#283c49',13,'#a5b9b7');
  box(428,294,37,47,'#355664',7);bar(433,329,27,r.ice,12,'#c1e9f3');
  for(let i=0;i<3;i++)line([[474+i*10,297],[474+i*10,339]],active==='purifier'?'#f2be76':'#a18b6c',5);
  box(508,294,23,47,'#162f3d',7);if(r.water>0)box(511,336-r.water*2.8,17,r.water*2.8,'#78cfde',4);
  circle(480,350,6,active==='purifier'?'#a0f4c6':'#8b9c9c');
  text('MELT + FILTER',480,273,17);text('Ice + power → water',480,381,14,'#f6e1bb');running('purifier',480,392);
  // Oxygen cell and its product cylinder. No pressure/dose/physiology claims.
  box(674,177,112,70,'#263c47',13,'#a2bbbd');
  box(686,187,37,48,'#243d50',9);text('H₂O',704,216,16,'#b6dfea');
  box(738,181,32,56,'#446563',12,'#a7cdb4');text('O₂',754,214,21,'#d7ffe8');
  if(active==='oxygen')for(let i=0;i<4;i++)circle(746+i*5,230-(time*15+i*9)%39,2,'#b6f3d1');
  circle(730,246,6,active==='oxygen'?'#a0f4c6':'#8b9c9c');
  text('OXYGEN',730,161,17);text('Water + power → O₂',730,282,14,'#f6e1bb');running('oxygen',730,293);
  // Protected drinking-water rack and a small backup solar wing share one E station.
  box(174,372,132,56,'#283d47',12,'#b7c7ba');
  for(let i=0;i<3;i++){
    box(187+i*36,381,24,35,'#152d3a',7);
    const amount=Math.max(0,Math.min(1,s.crewReserve-i));
    if(amount>0)box(190+i*36,411-25*amount,18,25*amount,'#87deea',4);
  }
  text('CREW WATER',240,365,17);text('Safe from the oxygen machine',240,452,13,'#e4ddcb');
  box(315,383,64,44,active==='solar'?'#426d80':'#2a4658',5,'#a9c9c5');
  for(let i=1;i<4;i++)line([[315+i*16,385],[315+i*16,425]],'#7dabbc',1);
  line([[316,405],[378,405]],'#7dabbc',1);line([[345,427],[345,440]],'#c1b396',5);
  if(active==='solar'){text('+ POWER',348,376,13,'#d4efc6');bar(316,446,62,r.power,32,'#e7c27d');}
  // The crew hatch glows only once drinking water and oxygen are both ready.
  box(822,389,63,92,'#253743',15,'#bbc6ba');
  box(831,400,45,72,s.ready?'#3f7566':'#394c55',10);
  circle(857,428,10,s.ready?'#c5f4cc':'#859b9e');
  line([[844,457],[863,457]],s.ready?'#c5f4cc':'#859b9e',3);
  text('CREW',854,382,15);text(s.ready?'READY':'3 WATER + 8 O₂',852,503,12,s.ready?'#e2ffcf':'#f2ddbe');
  // Sparse HUD. Number labels accompany colors, so status never depends on hue alone.
  box(0,0,960,107,'#13232fee',0);
  text('WATER!',40,40,27,'#edd49e','left');text(s.objective,40,83,17,'#e1e9e1','left');
  const meters=[['POWER',r.power,32,'#e6c27d'],['ICE',r.ice,12,'#b9d9e6'],['WATER',r.water,12,'#81d4e4'],['CREW',s.crewReserve,3,'#a9e8ba'],['O₂',r.oxygen,8,'#b3eacb']];
  meters.forEach(([label,n,max,color],i)=>{
    const x=440+i*102;text(label,x,25,12,color);text(`${Math.floor(n+1e-8)} / ${max}`,x,48,18,'#f1eee2');
    bar(x-36,57,72,n,max,color);
  });
  // One objective chevron. Keep the actor and common contextual prompt with the host.
  const target=ICE_OBJECTS[s.target];
  if(!s.complete && target && (!player || Math.hypot(player.x-target.x,player.y-target.y)>64)) {
    const y=target.y-87;c.globalAlpha=.75+.2*Math.sin(time*3);
    line([[target.x-8,y-7],[target.x,y],[target.x+8,y-7]],'#ffe7a2',4);
  }
  c.restore();
}
