import {CREW_ROSTER,drawCrewPatch} from './crew.js';

// Original cutaway room artwork. Equipment anchors stay at ROOM_OBJECTS positions.
const P={ink:'#263647',floor:'#657579',edge:'#91a49a',cream:'#ecdbb8',cyan:'#a5dfcc',orange:'#e8aa74',navy:'#344b5b'};
const box=(c,x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
const oval=(c,x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
const line=(c,points,color,width=2)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();};
const label=(c,value,x,y,size=17,color=P.cream)=>{c.font=`600 ${size}px 'Nunito', sans-serif`;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y);};
const tag=(c,value,x,y,size=17,color=P.cream)=>{c.font=`600 ${size}px 'Nunito', sans-serif`;const w=c.measureText(value).width+18;box(c,x-w/2,y-13,w,26,5,'#263c4be8');label(c,value,x,y,size,color);};
export function replyProgress(state) {
  const a=state.chapter||{};
  if(!['circuit','comms'].includes(state.phase)||!a.sent||a.replyReady)return null;
  const duration=Number.isFinite(a.requiredWaitSeconds)&&a.requiredWaitSeconds>0?a.requiredWaitSeconds:state.phase==='circuit'?12:15;
  return Math.max(0,Math.min(1,(Number.isFinite(a.wait)?a.wait:0)/duration));
}
function drawReplyProgress(c,state) {
  const progress=replyProgress(state);if(progress===null)return;
  box(c,650,212,160,10,5,'#263f50');box(c,650,212,Math.max(1,160*progress),10,5,P.cyan);
  oval(c,650+160*progress,217,6,6,'#e9d9af');
}
function bench(c,x,y,w,h,color='#bebda7') {
  oval(c,x+w/2,y+h-1,w*.55,12,'#1e344343');
  box(c,x,y+9,w,h-8,7,'#394c5b');box(c,x,y-12,w,h-5,7,color);
  box(c,x+7,y+h-12,w-14,7,2,'#7d8a85');
  for(const side of [9,w-15])box(c,x+side,y+h-4,6,10,1,'#344955');
}
function monitor(c,x,y,w,h,color=P.cyan) {
  box(c,x-w/2,y-h,w,h,7,'#344959');box(c,x-w/2+5,y-h+5,w-10,h-10,4,'#203b4b');
  line(c,[[x-w/2+10,y-h+10],[x-w/2+28,y-h+10]],'#bed8c666',2);
  box(c,x-4,y,8,9,1,'#435666');box(c,x-20,y+7,40,4,2,'#879d99');
  box(c,x+w/2-15,y-10,4,3,1,color);
}
function wall(c,phase,ready) {
  const warm=phase==='garden',sky=c.createLinearGradient(0,0,0,540);
  sky.addColorStop(0,warm?'#574a56':'#263a53');sky.addColorStop(1,warm?'#a97e69':'#546a77');
  c.fillStyle=sky;c.fillRect(0,0,960,540);
  // The hull has depth, high windows and a floor that leaves walking routes visible.
  box(c,56,115,851,380,24,'#1b2b3f');box(c,63,125,834,361,19,'#adbaa7');
  box(c,73,158,814,318,11,warm?'#8b8c7c':'#62787c');
  for(let y=186;y<473;y+=46) {
    line(c,[[76,y],[884,y]],warm?'#a29d8660':'#9bb4ac35',1);
    for(let x=95+((y/46|0)%2)*44;x<883;x+=88)line(c,[[x,y],[x,y+45]],'#c6c9aa1c',1);
  }
  box(c,71,144,818,16,2,'#c5c6ae');box(c,74,149,812,3,1,'#ebe1bf');
  for(const x of [118,391,664]) {
    box(c,x,83,177,63,10,'#27394e');box(c,x+6,89,165,51,6,'#9f8186');
    c.fillStyle='#b78376';c.beginPath();c.moveTo(x+7,128);c.lineTo(x+39,105);c.lineTo(x+82,126);c.lineTo(x+127,108);c.lineTo(x+169,129);c.lineTo(x+169,139);c.lineTo(x+7,139);c.fill();
    line(c,[[x+12,96],[x+47,96],[x+15,117]],'#d6d6b799',2);box(c,x+86,91,4,48,1,'#596d75');
  }
  // Service ducts and emergency strips give every room the same habitat identity.
  for(let i=0;i<5;i++)box(c,99+i*158,161,72,4,1,warm?'#f0cf93':ready?'#bce5cd':'#c4cfb6');
  line(c,[[82,460],[873,460]],'#2f4957',8);
  for(let x=96;x<862;x+=37)box(c,x,458,16,3,1,ready?P.cyan:P.orange);
  box(c,65,163,8,310,2,'#b9b9a2');box(c,881,163,8,310,2,'#b9b9a2');
  // This hatch is the actual exit at (860,450).
  box(c,825,399,61,76,8,'#344a5a');box(c,832,405,46,63,5,'#b9bba3');
  box(c,838,411,34,54,4,'#36525c');box(c,839,411,3,52,1,ready?P.cyan:P.orange);
  line(c,[[849,439],[862,439],[857,434]],P.cream,2);line(c,[[862,439],[857,444]],P.cream,2);
  label(c,'Hatch',855,491,15,P.cyan);
}
function crew(c,id,x,y,time=0,celebrate=false) {
  const who=CREW_ROSTER.find(p=>p.id===id),bob=celebrate?Math.sin(time*2+x)*1.5:0;
  c.save();c.translate(x,y-bob);oval(c,0,3,17,6,'#1c344444');
  box(c,-11,-13,8,15,3,'#344957');box(c,4,-13,8,15,3,'#344957');
  box(c,-15,-36,30,28,10,who.suit);box(c,-18,-28,6,17,3,who.accent);box(c,12,-28,6,17,3,who.suit);
  box(c,-13,-16,25,4,1,who.accent);drawCrewPatch(c,id,1,-25,10);
  box(c,-17,-55,34,30,13,'#334c59');box(c,-14,-53,28,25,11,who.suit);
  box(c,-12,-47,26,15,7,'#2e5066');box(c,-9,-45,21,9,4,'#a9cfca');
  line(c,[[-6,-43],[1,-43]],'#eef1ce',2);box(c,-5,-51,11,2,1,P.cream);
  box(c,-28,11,56,21,5,'#263c4be8');label(c,who.name,0,22,15);
  c.restore();
}
function plant(c,x,y,height,healthy=true) {
  box(c,x-7,y,14,10,2,'#806859');box(c,x-8,y-2,16,4,1,'#bca082');
  line(c,[[x,y],[x,y-height]],healthy?'#739676':'#a69870',2);
  for(let i=0;i<3;i++) {
    const up=y-height*(.3+i*.25),side=i%2?1:-1;
    oval(c,x+side*5,up,6,3,healthy?i%2?'#a8cd93':'#80b38a':'#b5ac7f');
  }
}
function cable(c,points,ready,time=0) {
  line(c,points,'#2e4555',7);line(c,points,ready?'#9ac6b4':'#b1997d',2);
  if(!ready)return;
  const segments=points.slice(1).map((p,i)=>({x:points[i][0],y:points[i][1],dx:p[0]-points[i][0],dy:p[1]-points[i][1],length:Math.hypot(p[0]-points[i][0],p[1]-points[i][1])}));
  const length=segments.reduce((total,p)=>total+p.length,0);
  for(let i=0;i<4;i++) {
    let distance=(time*25+i*length/4)%length;
    for(const segment of segments) {
      if(distance<=segment.length) {oval(c,segment.x+segment.dx*distance/segment.length,segment.y+segment.dy*distance/segment.length,2,2,P.cyan);break;}
      distance-=segment.length;
    }
  }
}
function fixedBenches(c,phase,chapter) {
  // These two footprints match TOPDOWN.interiorObstacles exactly.
  bench(c,360,235,80,70);bench(c,620,235,100,50);
  if(phase==='circuit') {
    box(c,374,228,35,28,3,'#596a73');for(let i=0;i<4;i++)box(c,378+i*7,232,3,17,1,'#d4d3b3');
    box(c,652,228,36,17,3,'#506b76');line(c,[[659,233],[679,233]],P.cyan,2);
  } else if(phase==='garden') {
    for(let i=0;i<3;i++)plant(c,376+i*23,247,chapter.planted?23:11,true);
    for(let i=0;i<4;i++)box(c,631+i*20,231,15,19,3,i%2?'#cfaf85':'#8fa994');
  } else {
    for(let i=0;i<3;i++)box(c,373+i*18,229,11,27,2,['#d4b795','#9babb3','#87a998'][i]);
    monitor(c,670,246,59,31,chapter.replyReady?P.cyan:P.orange);
  }
}
function circuit(c,s,time) {
  const a=s.chapter,ready=Boolean(a.fixed),signal=ready?P.cyan:P.orange;
  cable(c,[[240,207],[240,184],[464,184],[470,280]],ready,time);
  cable(c,[[470,354],[562,354],[562,188],[730,188],[730,209]],ready,time);
  bench(c,173,194,134,36);monitor(c,240,187,113,58);
  line(c,[[195,151],[211,151],[225,150],[240,151],[253,150],[281,151]],P.cyan,2);
  const trace=Array.from({length:15},(_,i)=>[195+i*6,ready?168:Math.sin(i*2+time*.8)>0?165:176]);
  line(c,trace,signal,2);tag(c,'Power trace',240,248);
  // A physical inverter with plugs, heat fins and a faulty or steady status lamp.
  oval(c,470,354,55,13,'#1c344444');box(c,423,272,94,79,9,'#354f5d');box(c,428,266,84,72,8,'#b7baa7');
  box(c,437,276,66,18,4,'#365462');line(c,[[445,285],[456,285],[463,ready?280:289],[474,285],[494,285]],signal,2);
  for(let i=0;i<6;i++)box(c,440+i*10,305,5,21,1,'#667e83');
  for(const side of [-1,1])box(c,470+side*43-4,296,8,27,2,ready?'#82b5a5':'#b68e77');
  oval(c,493,284,3,3,signal);tag(c,ready?'Inverter stable':'Inverter',470,377,18,signal);
  bench(c,680,194,100,35);monitor(c,730,188,79,51,a.replyReady?P.cyan:P.orange);
  for(let i=0;i<4;i++)line(c,[[707,153+i*6],[750-(i%2)*8,153+i*6]],i===3&&a.replyReady?P.cyan:'#82a7a7',2);
  tag(c,a.replyReady?'Earth replied':a.sent?'Reply on its way':'Earth link',730,249,18,a.replyReady?P.cyan:P.cream);
  drawReplyProgress(c,s);
  crew(c,'leo',553,310,time,ready);crew(c,'ari',785,328,time);
}
function garden(c,s,time) {
  const a=s.chapter,fed=Boolean(a.fed),planted=Boolean(a.planted),health=Boolean(a.health);
  // Warm lamps, growing leaves and four set places turn a repaired base into a home.
  const glow=c.createRadialGradient(470,314,5,470,326,260);
  glow.addColorStop(0,fed?'#f6c98332':'#f6c98315');glow.addColorStop(1,'#f6c98300');c.fillStyle=glow;c.fillRect(210,174,520,300);
  bench(c,167,187,146,45,'#c4bda1');box(c,177,171,126,21,5,'#806857');
  for(let i=0;i<6;i++)plant(c,189+i*20,183,planted?31:15,true);
  line(c,[[171,142],[171,128],[307,128],[307,142]],'#5a7578',3);box(c,172,140,134,5,2,planted?'#d9e7a8':'#c6c596');
  tag(c,planted?'Tray tended':'Grow tray',240,250,18,planted?P.cyan:P.cream);
  // The meal remains anchored at the actual middle interaction (470,350).
  bench(c,400,313,140,47,'#cbb394');box(c,409,304,122,32,8,'#dfc6a0');
  for(const x of [425,470,515]) {
    oval(c,x,320,14,8,'#677779');oval(c,x,318,12,7,'#e5dfb9');
    if(fed) {oval(c,x-3,318,6,3,s.mission.flags?.freshMeal?'#8eac72':'#c8a075');oval(c,x+4,316,4,3,'#d59564');}
    if(fed&&s.mission.flags?.freshMeal) {
      const rise=(time*.3+x)%1;
      line(c,[[x,311-rise*7],[x+2,307-rise*7],[x,303-rise*7]],'#f4e0b344',1);
    }
    box(c,x+15,312,5,10,2,'#9bb7ad');line(c,[[x-17,312],[x-17,323]],'#817d73',1);
  }
  box(c,464,306,12,8,3,fed?'#a4bb82':'#c7b38f');
  tag(c,fed?'Dinner together':'Crew meal',470,373,18,fed?'#f2d29b':P.cream);
  bench(c,680,192,100,38);monitor(c,730,185,77,51,health?P.cyan:P.orange);
  line(c,[[701,163],[712,163],[716,151],[722,174],[728,159],[735,163],[756,163]],health?P.cyan:'#91aeb2',2);
  tag(c,health?'Crew checked':'Health check',730,250,18,health?P.cyan:P.cream);
  crew(c,'nia',fed?340:185,fed?380:300,time,fed);crew(c,'mira',605,380,time,fed);
  crew(c,'leo',395,443,time,fed);crew(c,'ari',fed?555:790,fed?443:325,time,fed);
}
function comms(c,s,time) {
  const a=s.chapter,tuned=Boolean(a.tuned),received=Boolean(a.replyReady);
  cable(c,[[240,208],[240,183],[470,183],[470,301]],tuned,time);
  cable(c,[[470,348],[564,348],[564,183],[730,183],[730,210]],tuned,time);
  bench(c,173,195,134,35);monitor(c,240,186,114,64);
  // Dish aim is a diagram, not a NASA photograph or a live view of Mars.
  line(c,[[207,174],[207,154],[223,144]],'#c5d4bb',2);
  line(c,[[213,137],[224,145],[218,152]],'#d8c9a7',4);
  const target=tuned?[275,142]:[269,170];line(c,[[226,145],target],tuned?P.cyan:P.orange,2);
  box(c,268,133,10,6,2,'#d5c8a2');line(c,[[261,136],[267,136],[268,139],[278,139],[279,136],[285,136]],P.cyan,2);
  tag(c,a.camera?'Dish clue found':'Dish camera',240,250,18,a.camera?P.cyan:P.cream);
  // A gimbal and two handles make the alignment station a physical machine.
  bench(c,421,313,98,42);oval(c,470,306,33,17,'#3b5c69');oval(c,470,302,28,14,'#9fb6aa');
  line(c,[[450,301],[tuned?486:460,287],[490,302]],tuned?P.cyan:P.orange,3);
  for(const side of [-1,1]) {box(c,470+side*39-3,298,6,19,2,'#d8c8a5');oval(c,470+side*39,297,6,5,'#648391');}
  tag(c,tuned?'Relay aligned':'Aim relay',470,377,18,tuned?P.cyan:P.cream);
  bench(c,677,190,107,40);monitor(c,730,185,87,60,received?P.cyan:P.orange);
  for(let i=0;i<4;i++) {
    const filled=received||a.sent&&i<3;
    box(c,698+i*17,151,11,15,2,filled?'#9acaba':'#59798a');
    if(filled)line(c,[[701+i*17,156],[706+i*17,156]],'#e5e5bd',1);
  }
  tag(c,received?'Reports received':a.sent?'Reports sent':'Mission reports',730,250,18,received?P.cyan:P.cream);
  drawReplyProgress(c,s);
  // Rear-wall relay electronics glow steadily after a correct alignment.
  box(c,823,190,36,111,7,'#3a5363');for(let i=0;i<7;i++) {
    box(c,829,199+i*13,24,7,2,'#677d83');box(c,848,201+i*13,3,3,1,tuned?P.cyan:'#c0a17c');
  }
  crew(c,'ari',174,321,time,received);crew(c,'mira',783,324,time,received);
}

export function drawMissionRoom(c,state,time=0) {
  if(!['circuit','garden','comms'].includes(state.phase))return false;
  const a=state.chapter||{},ready=state.phase==='circuit'?a.fixed:state.phase==='garden'?a.fed:a.replyReady;
  c.save();wall(c,state.phase,ready);fixedBenches(c,state.phase,a);
  if(state.phase==='circuit')circuit(c,state,time);
  else if(state.phase==='garden')garden(c,state,time);
  else comms(c,state,time);
  c.restore();return true;
}
