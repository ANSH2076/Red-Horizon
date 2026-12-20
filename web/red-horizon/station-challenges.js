// Original training puzzles. Geometry, channels and tolerances are game balance,
// not flight procedures, biomedical readings or engineering qualifications.
import {CREW_ROSTER,drawCrewPortrait} from './crew.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const near=(a,b,r=34)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
export function createStationChallenge(kind,{title,variant='equipment',seed=0,difficulty='normal'}={}){
 if(!['cables','filter','seal','signal','inverter','meal','grow'].includes(kind))throw new Error('Unknown station task');
 if(!['normal','hard','extreme'].includes(difficulty))difficulty='normal';
 const offset=Math.abs(Math.trunc(Number(seed)||0))%3,order=[2,0,1],targets=[2,4,1];
 const c={kind,title:title||({cables:'Connect the leads',filter:'Fit the filter',seal:'Seal the seam',signal:'Find a clear signal',inverter:'Restore the essential circuit',meal:'Dinner with our crew',grow:'Help our seedlings grow'})[kind],variant,difficulty,
  completed:false,progress:0,mistakes:0,feedback:'',feedbackTime:0,time:0,paused:false,
  cursor:{x:280,y:190},row:0,side:0,column:0,navTime:0,selected:-1,
  order:order.slice(offset).concat(order.slice(0,offset)),links:[-1,-1,-1],targets:targets.slice(offset).concat(targets.slice(0,offset)),values:[0,0,0],latched:[false,false,false],
  points:[{x:290,y:300},{x:390,y:230},{x:490,y:330},{x:590,y:250},{x:690,y:310}].map(p=>({...p,y:p.y+(offset-1)*30})),completedSteps:[],
  target:{x:650,y:235},channel:0,targetChannel:2,steady:0};
 if(kind==='seal'){
  if(difficulty==='normal')c.points=[{x:320,y:310},{x:480,y:300},{x:640,y:310}];
  c.brushRadius={normal:58,hard:44,extreme:34}[difficulty];
 }
 if(kind==='inverter')Object.assign(c,{faultBranch:offset,isolated:false,busClosed:false});
 if(kind==='meal')Object.assign(c,{served:[false,false,false],crewIds:['mira','nia','ari']});
 if(kind==='grow')Object.assign(c,{phase:'water',watered:[false,false,false],lightX:260,plantGrowth:0,alignedTime:0,pour:{index:-1,time:0},lightTolerance:{normal:65,hard:45,extreme:30}[difficulty]});
 return c;
}
function feedback(c,text,wrong=false){c.feedback=text;c.feedbackTime=1.4;if(wrong)c.mistakes++;}
function segmentDistance(p,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,length=dx*dx+dy*dy;
 const t=length?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/length,0,1):0;
 return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);
}
export function updateStationChallenge(c,dt,input={}){
 if(c.paused||c.completed||!Number.isFinite(dt)||dt<=0)return c;
 const step=Math.min(dt,.05);c.time+=step;c.feedbackTime=Math.max(0,c.feedbackTime-step);c.navTime=Math.max(0,c.navTime-step);
 const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up);
 const p=input.pointer,previousCursor={...c.cursor};
 const validPointer=!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=960&&p.y>=0&&p.y<=540;
 const click=!!p?.pressed&&validPointer,held=!!p?.held&&validPointer;
 if(c.kind==='grow'&&c.pour.time>0)c.pour.time=Math.max(0,c.pour.time-step);
 if(c.kind==='signal'||c.kind==='seal'){
  if(dx||dy){const length=Math.hypot(dx,dy);c.cursor.x=clamp(c.cursor.x+dx/length*300*step,185,775);c.cursor.y=clamp(c.cursor.y+dy/length*300*step,140,400);}
  if((click||held)&&p.y<410)c.cursor={x:clamp(p.x,185,775),y:clamp(p.y,140,400)};
 }else if(c.kind==='grow'&&c.phase==='light'){
  if(dx)c.lightX=clamp(c.lightX+dx*220*step,260,700);
  if(click&&Math.abs(p.y-170)<=65)c.lightX=clamp(p.x,260,700);
 }else if((dx||dy)&&c.navTime===0){
  if(c.kind==='cables'){if(dx)c.side=dx>0?1:0;if(dy)c.row=clamp(c.row+dy,0,2);c.cursor={x:c.side?680:280,y:190+c.row*100};}
  else if(c.kind==='filter'){if(dx)c.column=clamp(c.column+dx,0,2);if(dy&&!c.latched[c.column])c.values[c.column]=clamp(c.values[c.column]-dy,0,4);}
  else if(c.kind==='inverter'){if(dx)c.column=clamp(c.column+dx,0,3);if(dy)c.column=dy>0?3:1;}
  else if(c.kind==='meal'||c.kind==='grow')c.column=clamp(c.column+(dx||dy),0,2);
  c.navTime=.16;
 }
 const activate=!!input.interact||click;
 if(c.kind==='cables'&&activate){
  const point=click?p:c.cursor;
  let left=-1,right=-1;
  for(let i=0;i<3;i++){if(near(point,{x:280,y:190+i*100}))left=i;if(near(point,{x:680,y:190+i*100}))right=i;}
  if(left>=0&&c.links[left]<0)c.selected=left;
  if(right>=0&&c.selected>=0){
   if(c.order[right]===c.selected){c.links[c.selected]=right;c.selected=-1;feedback(c,c.variant==='meal'?'Served!':'Connected!');}
   else feedback(c,'Match the shape.',true);
  }
  c.progress=c.links.filter(x=>x>=0).length/3;
 }else if(c.kind==='filter'&&activate){
  if(click){
   const column=Math.round((p.x-300)/180);
   if(column>=0&&column<3&&Math.abs(p.x-(300+column*180))<=60){
    c.column=column;
    if(p.y>=175&&p.y<=405&&!c.latched[column])c.values[column]=clamp(Math.round((385-p.y)/45),0,4);
    if(p.y>420&&p.y<485)latch(c);
   }
  }else latch(c);
 }else if(c.kind==='seal'&&(activate||held||dx||dy)){
  const before=c.completedSteps.length,sweep=held||dx||dy;
  while(c.completedSteps.length<c.points.length){
   const next=c.points[c.completedSteps.length];
   if(!(near(c.cursor,next,c.brushRadius)||(sweep&&segmentDistance(next,previousCursor,c.cursor)<=c.brushRadius)))break;
   c.completedSteps.push(c.completedSteps.length);
  }
  if(c.completedSteps.length>before)feedback(c,'Sealed!');
  else if(activate)feedback(c,'Follow the bright seam.',c.difficulty!=='normal');
  c.progress=c.completedSteps.length/c.points.length;
 }else if(c.kind==='signal'){
  if(input.interact||(click&&near(p,{x:770,y:452},60))){c.channel=(c.channel+1)%5;feedback(c,'Channel '+String.fromCharCode(65+c.channel));}
  const locked=near(c.cursor,c.target,32)&&c.channel===c.targetChannel;
  c.steady=locked?Math.min(.8,c.steady+step):0;c.progress=c.steady/.8;
 }else if(c.kind==='inverter'&&activate){
  let index=c.column;
  if(click){index=-1;for(let i=0;i<3;i++)if(near(p,{x:300+i*180,y:270},65))index=i;if(near(p,{x:480,y:452},100))index=3;}
  if(index>=0&&index<3){
   if(index===c.faultBranch){c.isolated=true;c.column=3;feedback(c,'Faulty branch isolated. Restore the essential bus.');}
   else feedback(c,'That branch is healthy. Use the flashing fault switch.',true);
  }else if(index===3){
   if(c.isolated){c.busClosed=true;feedback(c,'Essential power restored.');}
   else feedback(c,'Isolate the flashing faulty branch first.',true);
  }
  c.progress=c.busClosed?1:c.isolated?.5:0;
 }else if(c.kind==='meal'&&activate){
  let index=c.column;
  if(click){index=-1;for(let i=0;i<3;i++)if(near(p,{x:300+i*180,y:320},75))index=i;}
  if(index>=0&&!c.served[index]){c.served[index]=true;feedback(c,'Dinner served.');c.column=Math.max(0,c.served.indexOf(false));}
  c.progress=c.served.filter(Boolean).length/3;
 }else if(c.kind==='grow'){
  if(c.phase==='water'&&activate){
   let index=c.column;
   if(click){index=-1;for(let i=0;i<3;i++)if(near(p,{x:320+i*160,y:330},70))index=i;}
   if(index>=0&&!c.watered[index]){c.watered[index]=true;c.pour={index,time:.35};feedback(c,'Watered.');c.column=Math.max(0,c.watered.indexOf(false));}
   if(c.watered.every(Boolean)){c.phase='light';feedback(c,'Slide the lamp over our seedlings.');}
  }
  if(c.phase==='light'){
   c.alignedTime=Math.abs(c.lightX-480)<=c.lightTolerance?c.alignedTime+step:0;
   if(c.alignedTime>=.4){c.phase='grow';feedback(c,'Water and light. Watch our seedlings grow.');}
  }else if(c.phase==='grow')c.plantGrowth=Math.min(1,c.plantGrowth+step/2);
  c.progress=(c.watered.filter(Boolean).length+Number(c.phase==='grow')+c.plantGrowth)/5;
 }
 if(c.kind==='filter'){
  if(c.difficulty==='normal')for(let i=0;i<3;i++)if(c.values[i]===c.targets[i])c.latched[i]=true;
  c.progress=c.latched.filter(Boolean).length/3;
 }
 if(c.progress>=1-1e-8){c.progress=1;c.completed=true;feedback(c,'Ready!');}
 return c;
}
function latch(c){const i=c.column;if(c.latched[i])return;if(c.values[i]===c.targets[i]){c.latched[i]=true;feedback(c,'Latched!');}else feedback(c,'Line up the green marks.',true);}

export function drawStationChallenge(ctx,c,{reducedMotion=false}={}){
 const pulse=reducedMotion?0:(Math.sin(c.time*5)+1)/2;
 const box=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,16);ctx.fill();};
 const text=(value,x,y,size=24,color='#f4e9d0')=>{ctx.font=`600 ${size}px 'Nunito', sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(value,x,y);};
 const line=(points,color,width=7)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();};
 box(0,0,960,540,'#101e2c');box(140,105,680,315,'#263b49');
 // Physical housings stay visible behind each close-up, rather than a quiz page.
 for(const x of [160,800])for(const y of [145,395]){ctx.fillStyle='#8b9b9e';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();line([{x:x-3,y},{x:x+3,y}],'#22343e',2);}
 const instruction={cables:'Match the battery lead shapes',filter:c.difficulty==='normal'?'Line up the green marks':'Align · latch',seal:'Paint along the bright seam',signal:'Aim · match channel C',
  inverter:c.isolated?'Restore the essential bus':'Switch OFF the flashing faulty branch',meal:'Serve a food pack to each crew tray',grow:c.phase==='water'?'Water each seedling':c.phase==='light'?'Move the lamp over our seedlings':'Water and light. Our seedlings are growing.'};
 text(c.title,480,63,32);text(c.completed?'✓':instruction[c.kind],480,115,23,'#a9dacf');
 const colors=['#f0bd71','#8ed5d9','#c8a4e2'];
 function connector(x,y,index,active){
  ctx.fillStyle=colors[index];ctx.strokeStyle=active?'#ffffff':'#20313e';ctx.lineWidth=active?5:3;ctx.beginPath();
  if(index===0)ctx.arc(x,y,20,0,Math.PI*2);
  else if(index===1)ctx.rect(x-18,y-18,36,36);
  else{ctx.moveTo(x,y-23);ctx.lineTo(x+24,y+18);ctx.lineTo(x-24,y+18);ctx.closePath();}
  ctx.fill();ctx.stroke();
  if(c.variant==='meal')text(['H₂O','VEG','MEAL'][index],x+(x<480?-75:75),y,16);
 }
 if(c.kind==='cables'){
  if(c.variant==='meal'){
   for(let i=0;i<3;i++){box(185,160+i*100,115,65,'#527079');ctx.fillStyle='#d2d4bd';ctx.beginPath();ctx.ellipse(680,190+i*100,61,34,0,0,Math.PI*2);ctx.fill();}
  }
  for(let i=0;i<3;i++)if(c.links[i]>=0){
   if(c.variant==='meal')text('✓',530,190+c.links[i]*100,30,'#9dd6bb');
   else{
    line([{x:280,y:190+i*100},{x:405,y:190+i*100},{x:555,y:190+c.links[i]*100},{x:680,y:190+c.links[i]*100}],colors[i],9);
    if(c.feedbackTime>0){ctx.fillStyle='#e5fff0';ctx.beginPath();ctx.arc(288+(reducedMotion?190:(c.time*150)%380),190+i*100,3,0,Math.PI*2);ctx.fill();}
   }
  }
  if(c.selected>=0)line([{x:280,y:190+c.selected*100},{x:430,y:190+c.selected*100}],colors[c.selected],6);
  for(let i=0;i<3;i++){connector(280,190+i*100,i,c.selected===i);connector(680,190+i*100,c.order[i],false);}
  ctx.strokeStyle='#f7ecd1';ctx.lineWidth=2;ctx.strokeRect(c.cursor.x-32,c.cursor.y-32,64,64);
 }else if(c.kind==='filter'){
  if(c.variant==='harness'){
   box(210,155,540,250,'#667780');line([{x:245,y:165},{x:700,y:395}],'#e1bf85',26);line([{x:700,y:165},{x:245,y:395}],'#e1bf85',26);
  }else if(c.variant!=='grow')for(let x=190;x<780;x+=14)line([{x,y:170},{x,y:400}],'#889593',3);
  for(let i=0;i<3;i++){
   const x=300+i*180;box(x-38,178,76,225,'#162732');box(x-35,373-c.targets[i]*45,70,24,'#91cab8');
   line([{x:x-24,y:385-c.values[i]*45},{x:x+24,y:385-c.values[i]*45}],c.latched[i]?'#adedd1':'#f3d6a6',12);
   box(x-55,423,110,55,c.latched[i]?'#3e8272':c.column===i?'#718ba1':'#3b5263');text(c.latched[i]?'✓':c.difficulty==='normal'?'LINE UP':'LATCH',x,452,19);
   if(c.latched[i]&&c.feedbackTime>0){ctx.strokeStyle='#c9f3db';ctx.lineWidth=2;ctx.strokeRect(x-42,175,84,230);}
   if(c.variant==='grow')text(['WATER','LIGHT','FEED'][i],x,155,17);
  }
  if(c.variant==='grow'){
   box(185,375,55,38,'#73513e');line([{x:212,y:374},{x:212,y:335}],'#82b792',4);ctx.fillStyle='#8ac59c';ctx.beginPath();ctx.ellipse(203,347,13,6,.5,0,Math.PI*2);ctx.ellipse(221,339,13,6,-.5,0,Math.PI*2);ctx.fill();
  }
 }else if(c.kind==='inverter'){
  line([{x:225,y:180},{x:735,y:180}],'#8dbbb2',9);
  for(let i=0;i<3;i++){
   const x=300+i*180,fault=i===c.faultBranch,isolated=fault&&c.isolated;
   const color=fault&&!isolated?'#e59b80':'#9bd3ba';
   line([{x,y:180},{x,y:345}],isolated?'#516473':color,7);
   box(x-65,205,130,146,c.column===i?'#476474':'#344e5f');
   text(fault?'INVERTER':['AIR','LIGHTS','VENT'][i],x,226,17);
   ctx.fillStyle=fault&&!isolated?`rgba(240,156,121,${.65+pulse*.3})`:'#91d4b4';ctx.beginPath();ctx.arc(x+43,245,8,0,Math.PI*2);ctx.fill();
   box(x-17,249,34,68,'#182f3e');line([{x,y:281},{x:x+19,y:isolated?307:257}],isolated?'#a6b2ae':'#edd6a8',11);
   text(isolated?'OFF':fault?'FAULT':'ON',x,332,18,color);
  }
  line([{x:225,y:375},{x:735,y:375}],c.busClosed?'#9de0bf':'#657978',10);
  text('ESSENTIAL POWER',480,399,17,c.busClosed?'#a6e3c6':'#bccbc0');
  box(355,423,250,55,c.isolated?'#4f8876':'#445d6c');text(c.busClosed?'POWER RESTORED':'RESTORE BUS',480,451,21);
 }else if(c.kind==='meal'){
  box(190,363,580,42,'#92745e');box(205,354,550,35,'#c4ac8d');
  for(let i=0;i<3;i++){
   const x=300+i*180,who=CREW_ROSTER.find(person=>person.id===c.crewIds[i]);
   box(x-61,205,122,148,c.column===i?'#586f77':'#3b5562');
   drawCrewPortrait(ctx,who.id,x-36,153,72,c.served[i]?'happy':'determined');
   text(who.name,x,245,21);
   ctx.fillStyle='#e2ddbd';ctx.beginPath();ctx.ellipse(x,320,62,35,0,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#8faaa3';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,320,51,27,0,0,Math.PI*2);ctx.stroke();
   if(c.served[i]){
    box(x-33,305,66,25,'#b7c18a');box(x-26,309,26,16,'#7f9f73');box(x+7,307,17,19,'#d6a16d');text('✓',x,373,25,'#abd9bf');
   }else{box(x-30,365,60,22,'#b6ae91');text('SERVE',x,376,15,'#243f4e');}
  }
  text('Food packs for our crew',480,446,19,'#c7dacb');
 }else if(c.kind==='grow'){
  line([{x:260,y:170},{x:700,y:170}],'#9baba2',8);
  ctx.fillStyle='#e8d38a25';ctx.beginPath();ctx.moveTo(c.lightX-42,187);ctx.lineTo(c.lightX+42,187);ctx.lineTo(720,346);ctx.lineTo(240,346);ctx.fill();
  box(c.lightX-58,150,116,35,'#a9b9a7');box(c.lightX-48,178,96,7,'#f0d894');
  for(let i=0;i<3;i++){
   const x=320+i*160,height=8+(c.watered[i]?18:0)+c.plantGrowth*62;
   if(c.phase==='water'&&c.column===i){ctx.strokeStyle='#e8ddbb';ctx.lineWidth=2;ctx.strokeRect(x-63,255,126,136);}
   box(x-48,325,96,52,'#977260');box(x-53,320,106,17,'#b48a6c');
   ctx.fillStyle=c.watered[i]?'#4b5143':'#7e6e53';ctx.beginPath();ctx.ellipse(x,326,43,10,0,0,Math.PI*2);ctx.fill();
   line([{x,y:324},{x,y:324-height}],c.watered[i]?'#9bc17b':'#b4a16b',5);
   for(let j=0;j<2;j++){
    ctx.fillStyle=c.watered[i]?'#90b97c':'#b6ab7b';ctx.beginPath();ctx.ellipse(x+(j?10:-10),324-height*(j?.75:.45),15,7,j?-.45:.45,0,Math.PI*2);ctx.fill();
   }
   text(c.watered[i]?'✓ Watered':'WATER',x,402,18,c.watered[i]?'#b6dbad':'#c6d6d4');
  }
  if(c.pour.time>0){
   const x=320+c.pour.index*160;box(x+35,236,32,26,'#82bdc0');line([{x:x+37,y:251},{x:x+13,y:265},{x,y:306}],'#b4e5e0',4);
  }
  text('Growth time is shortened for our game.',480,450,18,'#d0d5bd');
 }else if(c.kind==='seal'){
  line(c.points,'#10202d',18);line(c.points,'#df8e74',3);
  for(let i=0;i<c.points.length;i++){
   const p=c.points[i];ctx.beginPath();ctx.arc(p.x,p.y,i===c.completedSteps.length?24+pulse*3:15,0,Math.PI*2);ctx.fillStyle=i<c.completedSteps.length?'#96ddbd':i===c.completedSteps.length?'#f3cf85':'#6b5360';ctx.fill();
   if(i<c.completedSteps.length&&i>0)line([c.points[i-1],p],'#9fd6cc',18);
  }
 }else{
  // A relay target or sensor contact, never a real radio/medical measurement.
  ctx.strokeStyle='#739297';ctx.lineWidth=2;for(let r=40;r<=120;r+=40){ctx.beginPath();ctx.arc(c.target.x,c.target.y,r,0,Math.PI*2);ctx.stroke();}
  ctx.fillStyle='#78bea955';ctx.beginPath();ctx.arc(c.target.x,c.target.y,32,0,Math.PI*2);ctx.fill();
  if(!reducedMotion){const angle=c.time*.9;line([{x:c.target.x,y:c.target.y},{x:c.target.x+Math.cos(angle)*112,y:c.target.y+Math.sin(angle)*112}],'#9acdc766',2);}
  line([{x:230,y:375},{x:c.cursor.x,y:c.cursor.y}],'#c6aa73',4);box(195,365,70,30,'#c6c8b8');
  box(710,423,120,55,'#4c6879');text('CH '+String.fromCharCode(65+c.channel),770,452,24);
  if(c.variant==='health'){box(185,350,95,45,'#b8b2a0');box(206,355,42,33,'#628f9e');line([{x:280,y:375},{x:325,y:375},{x:325,y:315}],'#d9c29a',5);text('SENSOR',230,418,17);}
 }
 if(c.kind==='seal'||c.kind==='signal'){
  const p=c.cursor;ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,11,0,Math.PI*2);ctx.moveTo(p.x-20,p.y);ctx.lineTo(p.x+20,p.y);ctx.moveTo(p.x,p.y-20);ctx.lineTo(p.x,p.y+20);ctx.stroke();
 }
 box(340,490,280,8,'#344e5c');box(340,490,Math.max(1,280*c.progress),8,'#9edabe');
 const controls={seal:'Drag along the seam · or move with arrows',inverter:'Click a switch · or arrows + Enter',meal:'Click a crew tray · or Enter to serve',grow:c.phase==='water'?'Click seedlings · or arrows + Enter':c.phase==='light'?'Click the lamp rail · or A / D':'Water + light. Watch our seedlings grow.'};
 text(c.feedbackTime>0?c.feedback:controls[c.kind]||'Mouse · or arrows + E / Enter',480,522,19,'#d0e0df');
}
