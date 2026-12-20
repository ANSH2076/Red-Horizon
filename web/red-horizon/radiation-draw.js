import {RADIATION_OBJECTS as OBJECTS,RADIATION_MONITOR_TARGETS as MONITORS} from './radiation.js';

const INK='#111e2b',CREAM='#f0dfc3',CYAN='#95d8ce',AMBER='#edbd80';
function box(c,x,y,w,h,fill,r=7,stroke){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke();}
}
function line(c,points,color,width=2){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function text(c,value,x,y,size=14,color=CREAM,align='center'){
  c.font=`600 ${size}px 'Nunito', sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y);
}
function circle(c,x,y,r,fill){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();}
function crew(c,p,time){
  const moving=p.called&&!p.arrived,walk=moving?Math.sin(time*11)*3:0;
  const remaining=p.target?Math.hypot(p.target.x-p.x,p.target.y-p.y):100;
  const arrival=p.arrived?1:p.called&&p.route===1?Math.max(0,1-remaining/70):0;
  if(arrival){
    c.save();c.globalAlpha=arrival*.23;c.fillStyle=CYAN;c.beginPath();c.ellipse(p.x,p.y+5,23,9,0,0,Math.PI*2);c.fill();c.restore();
  }
  c.fillStyle='#00000050';c.beginPath();c.ellipse(p.x,p.y+4,15,5,0,0,Math.PI*2);c.fill();
  box(c,p.x-12,p.y-28,24,24,p.suit,7);box(c,p.x-11,p.y-42,22,21,p.suit,9);
  box(c,p.x-8,p.y-38,16,9,'#36566c',4);line(c,[[p.x-5,p.y-36],[p.x+5,p.y-36]],'#c0e2e3',2);
  line(c,[[p.x-6,p.y-5],[p.x-7-walk,p.y+4]],'#b8c2bd',6);line(c,[[p.x+6,p.y-5],[p.x+7+walk,p.y+4]],'#b8c2bd',6);
  text(c,p.name,p.x,p.y+20,15,p.arrived?CYAN:CREAM);
  if(p.arrived)line(c,[[p.x+15,p.y-23],[p.x+19,p.y-19],[p.x+26,p.y-28]],'#a9dfc6',2);
  if(moving)text(c,'COMING',p.x,p.y+36,11,AMBER);
}
function monitor(c,x,y,status,small=false,time=0,label=''){
  const w=small?92:110,h=small?47:58;
  box(c,x-w/2,y-h+12,w,h,'#43586a',8,'#6b8994');
  box(c,x-w/2+7,y-h+19,w-14,h-17,INK,3);
  const ended=status==='ended',color=ended?CYAN:AMBER;
  c.save();c.beginPath();c.roundRect(x-w/2+7,y-h+19,w-14,h-17,3);c.clip();
  for(let row=0;row<3;row++)line(c,[[x-w/2+10,y-h+26+row*9],[x+w/2-10,y-h+26+row*9]],'#a5d4ce12',1);
  const sweep=x-w/2+7+(time*24)%(w-14);
  box(c,sweep-3,y-h+19,6,h-17,ended?'#95d8ce26':'#edbd8026',2);
  line(c,[[sweep,y-h+20],[sweep,y+1]],ended?'#95d8ce70':'#edbd8070',1);
  c.restore();
  if(small)text(c,'LOCAL MONITOR',x,y-13,10,'#c7d9d2');
  else line(c,[[x-w/2+13,y-9],[x-w/2+25,y-9],[x-w/2+32,y-18],[x-w/2+42,y-7],[x-w/2+51,y-12],[x+w/2-13,y-12]],color,2);
  // A steady warning lamp, without an alarm flash or visible space particles.
  circle(c,x+w/2-12,y+5,7,ended?'#95d8ce24':'#edbd8024');
  circle(c,x+w/2-12,y+5,3,color);
  if(small)box(c,x-48,y+17,96,24,ended?'#315a55':'#354c56',4,ended?'#a9d9bf':'#77969a');
  text(c,label||(ended?'ALL-CLEAR':'LOCAL ALERT'),x,y+29,small?10:14,color);
}

// Read-only world renderer. The host draws PLAYER, objective, messages and E
// prompts. Crew and moving air are owned by this chapter, with no collisions.
export function drawRadiation(c,s,time=s.time,{reducedMotion=false}={}){
  c.save();
  const t=reducedMotion||s.reducedMotion?0:s.paused?s.time:Number.isFinite(time)?time:s.time;
  const sky=c.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#182337');sky.addColorStop(1,'#0d1723');c.fillStyle=sky;c.fillRect(0,0,960,540);
  box(c,48,94,864,408,'#344553',24,'#5b7080');
  box(c,66,111,828,374,'#233542',15);
  for(let x=84;x<885;x+=54)line(c,[[x,116],[x,478]],'#a4c3c00a',1);
  for(let y=137;y<480;y+=43)line(c,[[72,y],[889,y]],'#a4c3c00c',1);
  // Lookout: appealing view, visibly different from the preplanned storm room.
  box(c,262,108,207,133,'#304651',12,'#566f7a');
  box(c,277,118,177,76,'#0e1b2a',12);
  c.save();c.beginPath();c.roundRect(283,124,165,64,8);c.clip();
  const mars=c.createLinearGradient(0,124,0,188);mars.addColorStop(0,'#775763');mars.addColorStop(1,'#d99975');c.fillStyle=mars;c.fillRect(283,124,165,64);
  c.fillStyle='#885f60';c.beginPath();c.moveTo(280,183);c.lineTo(320,153);c.lineTo(351,177);c.lineTo(407,157);c.lineTo(454,184);c.lineTo(454,195);c.lineTo(280,195);c.fill();
  c.restore();line(c,[[365,120],[365,191]],'#596f79',5);
  text(c,'LOOKOUT',365,215,16);text(c,'A view, not our storm room',365,237,12,'#bacbd0');
  // Local evidence station. It never reads or converts a DONKI flare class.
  monitor(c,150,170,s.alertStatus,false,t,s.monitorRead?'WARNING READ':'LOCAL ALERT');
  text(c,'PARTICLE MONITOR',150,121,14);
  text(c,'Simulated local alert',150,222,12,'#c1d0d4');
  box(c,97,238,108,19,'#435463',4);text(c,s.monitorRead?'EVIDENCE READ':'READ HERE',151,248,11,s.monitorRead?CYAN:AMBER);
  // Open work bay. Essential equipment keeps running while people shelter.
  box(c,281,315,139,67,'#465765',9,'#6a7b83');
  box(c,291,328,119,16,'#21303b',4);
  for(let i=0;i<4;i++)box(c,296+i*28,333,18,5,i===0?'#87cbbd':'#7b8b8e',2);
  line(c,[[309,360],[326,348],[335,356]],AMBER,5);circle(c,371,361,10,'#b3c0b4');circle(c,371,361,4,'#465765');
  text(c,'OPEN WORK BAY',350,405,15);text(c,'Tools stay. People shelter.',350,426,12,'#b5c8cc');
  // Planned shelter, with a thick supply-lined boundary and a clear doorway.
  box(c,572,92,326,252,'#102830',15,'#80958a');
  box(c,585,103,300,227,'#304e50',10);
  box(c,596,113,279,201,'#28464a',8);
  for(let i=0;i<8;i++){
    const x=594+i*34;
    box(c,x,99,27,26,'#567d80',5,'#88a7a0');box(c,x+7,105,13,14,'#7fb4bc',3);
    line(c,[[x+11,100],[x+18,100]],'#c7d6c1',3);
  }
  for(let i=0;i<5;i++){
    box(c,868,140+i*33,20,26,i%2?'#8c8069':'#577e83',4,'#a3b3a0');
    line(c,[[874,147+i*33],[882,147+i*33]],'#d7d4b8',2);
  }
  // Supplies cover the far wall; this is a designed room, not a magic barrel.
  box(c,741,106,114,25,'#4f6565',4);text(c,'WATER + SUPPLIES',798,118,11,'#e3e4c8');
  box(c,605,315,52,35,'#294950',2);line(c,[[603,315],[603,343]],CYAN,3);line(c,[[659,315],[659,343]],CYAN,3);
  text(c,'STORM ROOM',718,353,18,s.shelterChosen?CYAN:CREAM);
  text(c,'Our planned protected room',718,376,13,'#bdcfcc');
  if(s.shelterChosen){
    line(c,[[615,335],[625,326],[635,335]],CYAN,3);
    text(c,'CHOSEN',824,353,11,CYAN);
  }
  // Shelter's local instrument is independent of visible weather.
  const local=OBJECTS.status;
  monitor(c,local.x,local.y,s.alertStatus,true,t,s.allClearRead?'ALL-CLEAR READ':s.alertEnded?'READ ALL-CLEAR':'CHECK MONITOR');
  if(s.alertEnded&&!s.allClearRead){
    const hit=MONITORS.status;c.strokeStyle='#f1d39b';c.lineWidth=2;c.strokeRect(hit.x,hit.y,hit.w,hit.h);
  }
  // Air is recirculated inside the sealed cabin, with a return duct to its fan.
  line(c,[[845,205],[850,137],[725,137]],'#4e7273',8);
  line(c,[[845,205],[850,137],[725,137]],'#83afa4',2);
  box(c,718,141,51,38,'#526d68',5,'#9eb6a5');
  for(let i=0;i<4;i++)line(c,[[725,149+i*7],[762,149+i*7]],'#b9d3be',2);
  text(c,'AIR CLEANER',744,190,10,CYAN);
  box(c,785,151,59,44,'#536d70',8,'#a0b8ac');
  circle(c,815,174,17,INK);
  c.save();c.translate(815,174);c.rotate(s.ventilationOn?t*3.6:0);
  for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.beginPath();c.ellipse(7,-3,9,4,.4,0,Math.PI*2);c.fillStyle=s.ventilationOn?CYAN:'#a18c7b';c.fill();}
  circle(c,0,0,4,'#bbd4c9');
  c.restore();text(c,'CABIN FAN',815,211,12);text(c,s.ventilationOn?'ON · CABIN AIR':'CHECK FAN',815,228,10,s.ventilationOn?CYAN:AMBER);
  if(s.ventilationOn)for(let i=0;i<3;i++){
    const x=738+((t*13+i*32)%92);line(c,[[x,191],[x+7,191],[x+4,188]],'#93cabe66',1.5);
  }
  // A floor circle and crew card make headcount an actual place to visit.
  if(s.headcountConfirmed){
    c.fillStyle='#95d8ce1c';c.beginPath();c.ellipse(700,250,35,23,0,0,Math.PI*2);c.fill();
    line(c,[[684,249],[696,259],[716,240]],'#a9dfc6',3);
  }
  c.strokeStyle=s.headcountConfirmed?CYAN:'#91a9a2';c.lineWidth=2;c.setLineDash([5,5]);c.beginPath();c.ellipse(700,250,35,23,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
  text(c,s.headcountConfirmed?'CREW CHECKED':'CREW CHECK',700,213,13,s.headcountConfirmed?CYAN:CREAM);
  // Quiet staging changes only when the instrument state changes, never by HP.
  if(s.phase==='waiting'){
    box(c,482,423,283,49,'#203e45',7,'#5e8986');
    text(c,s.alertStatus==='easing'?'LOCAL ALERT EASING':'STAY TOGETHER',623,439,14,AMBER);
    text(c,'Story time is shortened for play',623,458,11,'#bfceca');
  }else if(s.alertEnded){
    box(c,482,423,283,49,'#254c49',7,'#7da699');
    text(c,s.allClearRead?'WALK TO ICE SUPPLIES →':'READ THE LOCAL MONITOR',623,439,14,CYAN);
    text(c,'Background space radiation remains',623,458,11,'#cfdbce');
  }
  // The hatch is locked by the model until the actual all-clear is read.
  if(s.allClearRead){
    box(c,838,398,66,91,'#95d8ce18',13,'#95d8ce80');
    line(c,[[865,398],[871,404],[877,398]],CYAN,3);
  }
  box(c,846,405,50,78, s.allClearRead?'#3e6e61':'#3c515a',10,'#829b99');
  box(c,853,412,36,64,'#172d36',7);circle(c,871,441,8,s.allClearRead?CYAN:'#8c9998');
  line(c,[[865,462],[877,462]],s.allClearRead?CYAN:'#8c9998',3);text(c,'ICE SUPPLIES',869,498,13);
  // Original crew actors; the parent astronaut is intentionally absent here.
  for(const p of [...s.crew].sort((a,b)=>a.y-b.y))crew(c,p,t);
  // Single restrained marker follows the next causal step. No flashing alarm.
  if(s.target&&OBJECTS[s.target]){
    const p=OBJECTS[s.target],y=p.y-77;
    line(c,[[p.x-7,y],[p.x,y+7],[p.x+7,y]],'#f3d69a',3);
  }
  c.restore();
}
