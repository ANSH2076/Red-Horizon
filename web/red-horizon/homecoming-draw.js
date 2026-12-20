import {CREW_ROSTER,drawCrewPatch} from './crew.js';
import {HOMECOMING_GATES,HOMECOMING_OBJECTS,HOMECOMING_LAB_UI} from './homecoming.js';

// Original illustrated homecoming. No live imagery, agency insignia or measured
// re-entry/laboratory values. Model findings carry their own scientific context.
const C={ink:'#203646',cream:'#fff0cf',cyan:'#a2e3df',green:'#b5d6a1',gold:'#f3c37d',ocean:'#346b83'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number(v)||0));
const noise=n=>{const x=Math.sin(n*127.1+19.7)*43758.5;return x-Math.floor(x);};
const box=(c,x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
const oval=(c,x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
const line=(c,points,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();};
const poly=(c,points,color)=>{c.fillStyle=color;c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();};
const text=(c,value,x,y,size=19,color=C.cream)=>{c.font=`700 ${size}px 'Nunito',sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(String(value),x,y);};
function tag(c,value,x,y,size=17,color=C.cream){c.font=`700 ${size}px 'Nunito',sans-serif`;const w=c.measureText(value).width+22;box(c,x-w/2,y-15,w,30,7,'#203646ed');text(c,value,x,y,size,color);}
function wrapped(c,value,x,y,width,size=19,maxLines=3){
  c.font=`600 ${size}px 'Nunito',sans-serif`;const words=String(value||'').split(/\s+/);let row='',lineIndex=0;
  for(const word of words){
    const next=row?row+' '+word:word;
    if(row&&c.measureText(next).width>width){text(c,row,x,y+lineIndex*(size+6),size);row=word;lineIndex++;if(lineIndex>=maxLines)return;}
    else row=next;
  }
  if(row)text(c,row,x,y+lineIndex*(size+6),size);
}
function capsule(c,x,y,t,hatch=false,heat=false,scale=1){
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(heat){
    const glow=c.createRadialGradient(0,21,6,0,12,80);glow.addColorStop(0,'#ffe3aaba');glow.addColorStop(.45,'#f29b6b66');glow.addColorStop(1,'#ee855b00');
    c.fillStyle=glow;c.fillRect(-85,-65,170,165);
    for(let side of [-1,1])poly(c,[[side*43,25],[side*55,-15],[side*38,-63-Math.sin(t*3)*6],[side*29,13]],'#eea57899');
  }
  poly(c,[[-49,16],[-43,-12],[-24,-50],[22,-50],[43,-12],[49,16]],'#344958');
  poly(c,[[-43,12],[-37,-12],[-20,-45],[18,-45],[37,-12],[43,12]],'#e5d8ba');
  box(c,-43,7,86,11,4,'#6f6b69');box(c,-48,17,96,9,4,'#304a59');
  box(c,-14,-34,28,23,8,'#344f60');box(c,-10,-31,20,15,5,'#9ac8cd');
  line(c,[[-6,-28],[3,-28]],'#eff1d3',2);box(c,-31,-8,12,3,1,'#b6967b');
  if(hatch){
    box(c,22,-17,18,30,7,'#243b4b');poly(c,[[41,-16],[55,-6],[55,14],[41,13]],'#b7b69e');
    line(c,[[29,7],[29,31],[48,52]],'#c5cbb5',3);
  } else {box(c,23,-16,16,28,5,'#b6b7a4');line(c,[[27,-11],[35,-11],[35,7]],'#768a8c',2);}
  c.restore();
}
function chute(c,x,y,t){
  const sway=Math.sin(t*.65)*4;
  for(const offset of [-116,0,116]){
    const px=x+offset+sway,py=y-190-Math.abs(offset)*.13;
    c.save();c.beginPath();c.moveTo(px-71,py+24);c.bezierCurveTo(px-65,py-45,px+65,py-45,px+71,py+24);c.closePath();c.clip();
    box(c,px-80,py-45,160,75,0,'#f4e3c0');
    for(let k=-2;k<=2;k++)poly(c,[[px+k*27-9,py-40],[px+k*31-13,py+29],[px+k*31+6,py+29],[px+k*27+5,py-40]],'#d98a64');
    c.restore();line(c,[[px-71,py+24],[x-13,y-39],[px+71,py+24]],'#d8e5dbb0',1.1);
    line(c,[[px,py+23],[x+10,y-39]],'#d8e5db99',1.1);
  }
}
function ocean(c,t,evening=false){
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,evening?'#57768b':'#6fa2ba');sky.addColorStop(.5,evening?'#e3b997':'#d2dcd3');sky.addColorStop(.51,'#5b93a6');sky.addColorStop(1,'#284d6b');c.fillStyle=sky;c.fillRect(0,0,960,540);
  oval(c,758,177,35,35,'#fff0c1');
  for(let i=0;i<15;i++){
    const y=283+i*17,x=(noise(i+5)*1000+t*(i%2?3:-2)+1000)%1100-60;
    line(c,[[x,y],[x+37+noise(i)*75,y-2],[x+71+noise(i)*70,y]],i%3?'#a8c7c24a':'#d2ded06b',1.5);
  }
  for(let i=0;i<5;i++)oval(c,745+Math.sin(i)*15,284+i*19,18+i*7,2,'#f8d39b25');
}
function person(c,p,id,t,wave=false,expression='happy',scale=1){
  const who=CREW_ROSTER.find(crew=>crew.id===id),suit=who?.suit||'#e9e0c5',skin=who?.skin||'#c48c68',hair=who?.hair||'#4c3d3d';
  const speed=Math.hypot(p.vx||0,p.vy||0),step=Math.sin(t*9)*Math.min(2.5,speed*.04);
  c.save();c.translate(p.x,p.y);c.scale(scale,scale);oval(c,0,3,18,5,'#20364635');
  box(c,-10-step,-15,8,17,3,'#344b5e');box(c,3+step,-15,8,17,3,'#344b5e');
  box(c,-15,-43,30,34,10,suit);box(c,-12,-18,24,5,2,who?.accent||'#bb987a');
  line(c,[[-12,-35],[-19,-17]],suit,7);
  if(wave)line(c,[[12,-35],[23,-44],[22+Math.sin(t*2)*2,-58]],suit,7);
  else line(c,[[12,-35],[19,-17]],suit,7);
  if(who)drawCrewPatch(c,id,1,-32,11);
  oval(c,0,-58,15,17,skin);oval(c,-14,-56,3,5,skin);oval(c,14,-56,3,5,skin);
  if(id==='nia')for(let i=0;i<5;i++)oval(c,-11+i*5,-69-Math.sin(i*.7)*3,5,5,hair);
  else {poly(c,[[-14,-58],[-13,-71],[-4,-76],[10,-72],[15,-63],[8,-67],[-4,-68],[-11,-63]],hair);}
  c.strokeStyle=hair;c.lineWidth=1.5;c.beginPath();
  if(expression==='relieved'){c.moveTo(-8,-57);c.quadraticCurveTo(-5,-60,-2,-57);c.moveTo(3,-57);c.quadraticCurveTo(6,-60,9,-57);}
  else{c.moveTo(-8,-62);c.lineTo(-2,-61);c.moveTo(3,-61);c.lineTo(9,-62);}
  c.stroke();
  if(expression!=='relieved'){oval(c,-5,-57,1.5,2,'#34404a');oval(c,6,-57,1.5,2,'#34404a');}
  c.strokeStyle='#744a40';c.beginPath();c.moveTo(-5,-50);c.quadraticCurveTo(0,-45,6,-50);c.stroke();
  if(id==='ari'){c.strokeStyle='#4e7080';c.beginPath();c.roundRect(-11,-61,11,9,3);c.roundRect(2,-61,11,9,3);c.moveTo(0,-57);c.lineTo(2,-57);c.stroke();}
  if(who)tag(c,who.name,0,20,16);
  else tag(c,'You',0,20,16,C.cyan);
  c.restore();
}
function reentry(c,h,t){
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#14283f');sky.addColorStop(.7,'#477990');sky.addColorStop(1,'#b3d8d5');c.fillStyle=sky;c.fillRect(0,0,960,540);
  for(let i=0;i<30;i++)oval(c,noise(i)*960,noise(i+41)*210,i%9?1:1.8,1,'#e0e8d8a0');
  oval(c,480,1100,880,740,'#b3ede626');oval(c,480,1108,880,740,'#72bdd1');oval(c,480,1122,880,740,'#326f98');
  poly(c,[[48,469],[190,414],[274,430],[316,479],[271,540],[72,540]],'#78a88e');
  poly(c,[[675,461],[802,423],[916,472],[960,540],[734,540]],'#91b28e');
  for(let i=0;i<4;i++)line(c,[[100+i*227,444+i*8],[155+i*227,437+i*8],[213+i*227,441+i*8]],'#e8eee4a0',5);
  const gates=HOMECOMING_GATES;
  for(let i=h.gateIndex||0;i<gates.length;i++){
    const g=gates[i];c.beginPath();c.ellipse(g.x,g.y,g.rx,g.ry,-.08,0,Math.PI*2);c.strokeStyle=i===(h.gateIndex||0)?C.cyan:'#b5d5d452';c.lineWidth=i===(h.gateIndex||0)?3:1.5;c.stroke();
  }
  const p=h.capsule||{x:270,y:65};capsule(c,p.x,p.y,t,false,true,1.02);
  tag(c,'EARTH · RE-ENTRY',480,46,22);text(c,'A / D · Follow the wide glow',480,491,19);
}
function splashdown(c,h,t){
  ocean(c,t);const p=h.capsule||{x:520,y:320};
  if(h.parachute)chute(c,p.x,p.y,t);
  oval(c,p.x,p.y+30,91,9,'#d7eeeb48');oval(c,p.x,p.y+28,61,6,'#eef1d580');
  capsule(c,p.x,p.y,t,false,false,1.05);
  if(!h.parachute||h.rescueReady){
    oval(c,p.x,p.y+22,62,13,'#e6ab67');oval(c,p.x,p.y+19,49,7,'#eed4a4');
  }
  tag(c,'SPLASHDOWN',480,46,24);text(c,'Safe on the ocean.',480,490,21);
}
function recovery(c,h,t){
  ocean(c,t,true);
  poly(c,[[90,405],[930,405],[900,490],[180,490]],'#294d63');
  poly(c,[[115,382],[913,382],[930,410],[90,410]],'#8bacae');box(c,145,403,745,58,5,'#637f88');
  line(c,[[126,397],[895,397]],'#e4d8b3',3);
  for(let x=155;x<900;x+=73){line(c,[[x,390],[x,360]],'#b8c9c1',3);line(c,[[x,360],[x+68,360]],'#b8c9c1',2);}
  box(c,744,296,152,106,12,'#d3d6c0');box(c,754,305,132,24,6,'#769aa3');
  box(c,796,335,48,67,8,'#315364');box(c,802,341,36,61,5,'#7caaa9');
  line(c,[[810,365],[827,365],[822,360]],C.cream,2);line(c,[[827,365],[822,370]],C.cream,2);
  box(c,851,344,26,24,4,'#e6ac77');line(c,[[858,356],[870,356]],'#f2dfb6',3);
  // Capsule stays closed through re-entry and water landing; only this safe deck
  // scene can open its hatch and show people stepping out.
  const p=h.capsule||HOMECOMING_OBJECTS.capsule;oval(c,p.x,p.y+24,67,14,'#dba96c');capsule(c,p.x,p.y,t,Boolean(h.capsuleHatchOpen));
  poly(c,[[343,347],[359,347],[390,408],[368,408]],'#c4c9ad');
  line(c,[[345,347],[373,400]],'#566e76',2);line(c,[[357,347],[387,400]],'#566e76',2);
  for(let i=0;i<5;i++)line(c,[[350+i*6,358+i*9],[363+i*6,358+i*9]],'#edf0ce',2);
  for(const [i,p] of (h.crew||[]).entries()){
    if(p.exited&&!p.recovered)person(c,p,p.id,t,false,'relieved',.83);
    if(p.recovered){const who=CREW_ROSTER.find(crew=>crew.id===p.id);oval(c,768+i*29,315,5,6,who?.skin||'#d1ad83');box(c,763+i*29,321,10,6,3,who?.suit||C.cream);}
  }
  if(h.capsuleHatchOpen&&h.actor)person(c,h.actor,null,t,false,'relieved',.9);
  tag(c,'RECOVERY DECK',480,48,23);tag(c,h.rescueReady?'Crew together':'Rescue hatch',820,447,17,C.cyan);
}
function harbor(c,t){
  ocean(c,t,true);poly(c,[[0,252],[74,220],[114,244],[168,211],[250,245],[332,219],[413,250],[960,252],[960,322],[0,322]],'#617d7f');
  for(let i=0;i<7;i++){const x=40+i*139;box(c,x,204-i%2*22,84,76,6,'#8faba3');for(let k=0;k<3;k++)box(c,x+12+k*22,218-i%2*22,11,19,2,'#d7d9b6');}
  poly(c,[[0,292],[960,292],[960,540],[0,540]],'#c6af92');
  for(let y=337;y<540;y+=41)line(c,[[0,y],[960,y]],'#e8d4b159',1);
  line(c,[[0,284],[960,284]],'#e6ddbd',6);
}
function celebration(c,h,t,quiet=false){
  harbor(c,t);box(c,204,115,552,65,11,'#345c6a');text(c,'WELCOME HOME',480,148,34,C.cream);
  line(c,[[85,109],[480,71],[875,109]],'#d1d6b6',2);
  for(let i=0;i<18;i++){const x=100+i*44,y=106-Math.sin(i/17*Math.PI)*34;poly(c,[[x,y],[x+18,y-2],[x+11,y+22]],['#c88870','#e0c58e','#86b2a4','#799ead'][i%4]);}
  // A bounded audience around the edges leaves the player and crew path open.
  for(let i=0;i<24;i++){
    const x=30+i*40,y=263+(i%3)*8,skin=['#c48e6e','#91634e','#deb88c','#b07e60'][i%4];
    box(c,x-10,y-20,20,30,7,['#6d8d91','#ad846f','#849b7c','#a5a18b'][i%4]);oval(c,x,y-26,9,11,skin);
    if(i%3===0){line(c,[[x+9,y-12],[x+18,y-34]],'#cfbc95',2);poly(c,[[x+18,y-34],[x+37,y-29+Math.sin(t+i)*2],[x+18,y-20]],i%2?'#e7c389':'#9fc6b3');}
  }
  box(c,269,308,422,48,7,'#8f8077');box(c,258,300,444,14,5,'#e9cfab');
  for(let i=0;i<CREW_ROSTER.length;i++)person(c,{x:330+i*100,y:340},CREW_ROSTER[i].id,t,true,'happy',.95);
  if(!quiet&&h.actor)person(c,h.actor,null,t,true,'happy');
  if(!quiet){
    for(let i=0;i<35;i++){const x=(noise(i+80)*960+t*(i%2?5:-3)+960)%960,y=83+(noise(i+25)*285+t*(8+i%5))%285;c.save();c.translate(x,y);c.rotate(noise(i)*3+t*.4);box(c,-2,-1,4,3,1,['#f5d599','#c18d8d','#b2d4b6','#9cc8ce'][i%4]);c.restore();}
    tag(c,'Together, we brought everyone home.',480,475,23);
    oval(c,800,405,26,10,'#e5d7b688');line(c,[[800,399],[800,367]],'#456c72',3);poly(c,[[802,367],[827,374],[802,383]],C.gold);
  }
}
function sampleIntegrity(h){return h.labFindings?.[0]?.integrity||'no-sample';}
function instrument(c,index,x,y,scale,h,t){
  const noSample=sampleIntegrity(h)==='no-sample';
  c.save();c.translate(x,y);c.scale(scale,scale);
  if(index===0){
    box(c,-46,-19,88,14,6,'#365567');box(c,-23,-26,13,18,3,'#728b90');
    line(c,[[-24,-24],[-33,-72],[-3,-100],[21,-83]],'#abbeb4',13);
    line(c,[[17,-86],[32,-105]],'#344c5c',13);box(c,-20,-49,47,6,2,'#344c5c');
    box(c,7,-74,13,19,4,'#4c6e7e');oval(c,-19,-54,9,9,'#6f9096');oval(c,-19,-54,4,4,'#d9d8b5');
    box(c,-5,-53,18,3,1,noSample?'#aac4c3':'#d6b183');
  }else if(index===1){
    box(c,-65,-70,130,66,9,'#b2c1b3');box(c,-51,-60,102,43,5,'#294d60');
    const focus=h.activeInstrument?.focus||0,target=h.activeInstrument?.target||.5;
    for(let k=0;k<2;k++){
      const p=k?focus:target,points=[];for(let i=0;i<20;i++)points.push([-43+i*4.6,-28-Math.exp(-Math.pow((i/19-p)*7,2))*22]);
      line(c,points,k?'#e9c58b':'#9ad2c8',1.8);
    }
    for(let i=0;i<3;i++)box(c,-43+i*34,-14,17,5,1,['#8bb7a9','#dab484','#88a4b4'][i]);
  }else{
    box(c,-62,-15,124,12,4,'#4e6a77');
    for(let i=0;i<3;i++){
      const px=-36+i*37;box(c,px-8,-60,16,43,5,'#a7c9c899');box(c,px-9,-65,18,9,3,'#d4ccaa');
      if(!noSample&&i<2)box(c,px-5,-37,10,17,3,i?'#b2b298':'#b7947e');
      line(c,[[px-4,-50],[px+4,-50]],'#f0e3b8',2);
    }
    line(c,[[-49,-19],[49,-19]],'#9fb4a5',2);
  }
  c.restore();
}
function labRoom(c,h,t,intro=false){
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#8eaeb0');sky.addColorStop(1,'#d6d5bb');c.fillStyle=sky;c.fillRect(0,0,960,540);
  box(c,54,100,852,388,22,'#b6c6bd');box(c,65,122,830,354,15,'#788f91');
  for(let y=304;y<475;y+=42)line(c,[[68,y],[892,y]],'#c5d5c44a',1);
  for(let x=100;x<890;x+=80)line(c,[[x,305],[x,473]],'#c5d5c42a',1);
  for(let i=0;i<4;i++){const x=92+i*205;box(c,x,104,164,66,8,'#406a7d');box(c,x+6,110,152,54,5,'#a6d3d4');poly(c,[[x+6,155],[x+48,131],[x+94,149],[x+158,125],[x+158,164],[x+6,164]],'#83a68c');line(c,[[x+15,117],[x+45,117],[x+15,138]],'#edf0ce88',2);}
  const names=['Microscope','Spectra','Seal record'];
  for(let i=0;i<3;i++){
    const x=HOMECOMING_OBJECTS.instruments[i].x,done=(h.labDone||[]).includes(i);
    oval(c,x,274,86,15,'#294b5c32');box(c,x-85,213,170,63,7,'#456675');box(c,x-87,203,174,45,7,'#e1dbc0');
    box(c,x-76,253,152,7,2,'#9bad9e');instrument(c,i,x,227,1,h,t);
    tag(c,done?'✓ '+names[i]:names[i],x,291,17,done?C.green:C.cream);
  }
  // Crew remain on the edges of the actual laboratory walking area.
  person(c,{x:95,y:275},'leo',t,false,'relieved',.7);
  person(c,{x:867,y:280},'ari',t,false,'happy',.7);
  if(!intro&&h.actor)person(c,h.actor,null,t,false,'happy',.9);
  if(h.labResult&&!h.activeInstrument){
    box(c,180,14,600,112,13,'#263f4fec');text(c,h.labResult.title||'Sample notes',480,41,21,C.green);
    wrapped(c,h.labResult.result||h.labResult.text,480,75,558,18,2);
    tag(c,'DAYS LATER · FICTIONAL TRAINING LAB',480,140,13,C.cyan);
  }else{tag(c,'DAYS LATER',480,44,26);tag(c,'FICTIONAL TRAINING LAB',480,83,13,C.cyan);}
  box(c,847,370,47,85,8,'#426879');box(c,853,376,35,73,5,'#98b7ab');line(c,[[862,413],[882,413],[875,406]],C.cream,3);line(c,[[882,413],[875,420]],C.cream,3);
  if(intro){box(c,200,335,560,99,13,'#263f4fee');text(c,'A small sample. New questions.',480,370,27);text(c,'Explore the three benches with Noah.',480,406,20,C.cyan);}
}
function labCloseup(c,h,t){
  labRoom(c,h,t);box(c,0,0,960,540,0,'#1c3449c9');box(c,140,104,680,315,18,'#afc1b1');box(c,152,116,656,290,12,'#e0dcc0');
  const a=h.activeInstrument,index=clamp(a.index,0,2),names=['Focus the microscope','Compare the traces','Check the sample record'];
  tag(c,names[index],480,71,25);instrument(c,index,430,248,1.65,h,t);
  if(sampleIntegrity(h)==='no-sample')text(c,'REFERENCE MATERIAL',480,97,13,C.cyan);
  if(index===0){
    oval(c,610,219,65,65,'#355666');oval(c,610,219,57,57,'#b4c4aa');
    const blur=Math.abs(a.focus-a.target)*9;
    for(let i=0;i<10;i++){const x=610+(noise(i+9)-.5)*74,y=219+(noise(i+36)-.5)*70;oval(c,x,y,4+noise(i)*5+blur,3+noise(i+3)*5+blur,i%2?'#8a8e7f':'#c9b293');}
  }else if(index===2){
    box(c,590,161,145,117,7,'#f0e8c9');for(let i=0;i<4;i++)line(c,[[606,182+i*19],[720-(i%2)*31,182+i*19]],'#9cae9f',3);
    text(c,sampleIntegrity(h)==='no-sample'?'REFERENCE':'SAMPLE LOG',663,260,13,'#42616c');
  }
  const {left,right}=HOMECOMING_LAB_UI.rail,focus=clamp(a.focus),target=clamp(a.target),x=left+(right-left)*focus,tx=left+(right-left)*target,band=(right-left)*.1;
  box(c,left,350,right-left,16,8,'#466a78');box(c,tx-band,338,band*2,40,5,'#a3c9a2');line(c,[[tx,341],[tx,376]],'#ecedc4',2);
  box(c,x-8,333,16,50,5,'#f1c789');line(c,[[x,340],[x,376]],'#56707a',2);
  text(c,'← / →  Align the markers',480,309,19,'#355665');
  for(const [button,label,color] of [[HOMECOMING_LAB_UI.leave,'Back','#577784'],[HOMECOMING_LAB_UI.capture,'Capture',Math.abs(focus-target)<=.1?'#9bc8a7':'#d5c5a0']]){oval(c,button.x,button.y,button.r,button.r,color);text(c,label,button.x,button.y-6,19,'#263f4f');if(label==='Capture')text(c,'E / Enter',button.x,button.y+16,13,'#355665');}
  if(h.labResult)text(c,h.labResult.title,480,464,17,C.cyan);
}

export function drawHomecoming(ctx,h,time=h?.time,{reducedMotion=false}={}){
  if(!h)return false;
  const t=reducedMotion?0:Number.isFinite(time)?time:0;
  ctx.save();
  try{
    if(h.phase==='reentry')reentry(ctx,h,t);
    else if(h.phase==='splashdown')splashdown(ctx,h,t);
    else if(h.phase==='recovery')recovery(ctx,h,t);
    else if(h.phase==='lab-intro')labRoom(ctx,h,t,true);
    else if(h.phase==='lab')h.activeInstrument?labCloseup(ctx,h,t):labRoom(ctx,h,t);
    else if(h.phase==='credits'||h.phase==='complete'){celebration(ctx,h,t,true);box(ctx,0,0,960,540,0,'#172c40b0');}
    else celebration(ctx,h,t);
  }finally{ctx.restore();}
  return true;
}
