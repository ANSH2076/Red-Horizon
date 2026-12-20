import {LEAK_OBJECTS} from './stage5.js';

// Read-only renderer. The host draws its own astronaut, carried patch and prompt.
export function drawLeak(ctx,s,player,time=s.time) {
  const c=ctx;
  const box=(x,y,w,h,fill,r=8,stroke=null)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}};
  const line=(points,color,width=2)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  const text=(t,x,y,size=12,color='#b8c6cd',align='center')=>{c.font=`600 ${size}px 'Nunito', sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(t,x,y);};
  const circle=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
  const smallbar=(x,y,value,color,w=84)=>{box(x,y,w,5,'#14242c',2);box(x,y,w*Math.max(0,Math.min(1,value/100)),5,color,2);};
  const meter=(x,y,value,color,label)=>{circle(x,y,6,color);smallbar(x+13,y-3,value,color,70);text(label,x+90,y+4,10,'#b7c9cd','left');};

  c.save();
  const bg=c.createLinearGradient(0,0,0,540);bg.addColorStop(0,'#131d29');bg.addColorStop(1,'#070e19');c.fillStyle=bg;c.fillRect(0,0,960,540);
  // Mars beyond the observatory, framed by a heavy pressure hull.
  circle(110,62,1.4,'#d9d3b5');circle(705,44,1,'#d9d3b5');circle(800,76,1.3,'#d9d3b5');
  box(54,94,852,416,'#080e17',48);box(62,90,836,410,'#263440',40,'#435565');
  box(80,114,800,360,'#0e1c29',27);
  c.save();c.beginPath();c.roundRect(88,122,784,345,22);c.clip();
  const floor=c.createLinearGradient(0,140,0,470);floor.addColorStop(0,'#263442');floor.addColorStop(1,'#182b38');c.fillStyle=floor;c.fillRect(80,120,800,360);
  for(let y=145;y<470;y+=42)for(let x=90;x<880;x+=55){c.fillStyle=(x+y)%3?'#293b4618':'#4a5c6422';c.fillRect(x,y,54,41);}
  for(let y=165;y<470;y+=42)line([[88,y],[872,y]],'#c2dee508',1);
  line([[325,140],[325,456]],'#a2b5bd15');line([[590,140],[590,456]],'#a2b5bd15');
  c.restore();
  box(340,116,260,96,'#0a111b',17,'#415365');
  c.save();c.beginPath();c.roundRect(348,124,244,80,12);c.clip();
  const sky=c.createLinearGradient(0,124,0,204);sky.addColorStop(0,'#5a3e48');sky.addColorStop(1,'#cf815f');c.fillStyle=sky;c.fillRect(348,124,244,80);
  circle(548,146,12,'#f4caa2');
  c.fillStyle='#82585b';c.beginPath();c.moveTo(348,180);c.lineTo(410,156);c.lineTo(447,178);c.lineTo(515,163);c.lineTo(592,181);c.lineTo(592,204);c.lineTo(348,204);c.fill();
  c.fillStyle='#bd765a';c.beginPath();c.moveTo(348,191);c.quadraticCurveTo(425,170,495,195);c.lineTo(592,180);c.lineTo(592,204);c.lineTo(348,204);c.fill();
  for(let i=0;i<12;i++){c.fillStyle='#f9c49a35';c.fillRect(348+(i*69+time*5)%244,160+(i*13)%42,13,1);}
  c.restore();line([[470,122],[470,205]],'#3d4a59',5);
  // Ceiling cables and floor circuit. Their flow shows which system has power.
  line([[115,125],[115,145],[666,145],[666,278]],'#111b25',9);
  const wire=s.mode==='oxygen'?'#69ded6':s.mode==='heat'?'#f3ad66':'#596a70';
  line([[600,445],[600,410],[470,410],[470,350]],s.mode==='heat'?wire:'#465a64',5);
  line([[600,410],[735,410],[735,350]],s.mode==='oxygen'?wire:'#465a64',5);
  box(584,428,32,34,'#2c3f4b',5,'#526773');
  line([[601,432],[594,445],[602,445],[597,456]],'#f6cc7c',2);
  // Pressure reserve: stored mixed cabin gas, distinct from oxygen generator.
  box(191,144,98,66,'#122330',15,'#6a838f');
  for(let i=0;i<2;i++){box(201+i*38,153,27,44,s.pressureRestored?'#46606a':'#7796a0',11);line([[207+i*38,158],[221+i*38,158]],'#adc5cc',3);}
  circle(240,202,12,'#101d27');circle(240,202,7,s.pressureRestored?'#6ed7bb':'#e8bc76');
  line([[234,202],[246,202]],'#132b33',2);line([[240,196],[240,208]],'#132b33',2);
  text('AIR RESERVE',240,135,10,'#acbeca');
  // A tactile patch kit on a little storage bench.
  box(127,367,106,47,'#101c27',8);box(131,362,98,32,'#344c5a',7,'#526c7b');
  if(!s.patchCarried&&!s.leakSealed){box(150,345,61,32,'#344b58',6,'#68808a');box(156,350,12,21,'#dddcc6',3);box(159,345,6,5,'#94a3aa',1);circle(190,360,11,'#d9a45e');circle(190,360,4,'#344b58');}
  text('KAPTON + EPOXY',180,433,9,'#b3c4cc');
  // Fractured seal, drifting particles, then a visibly bolted patch.
  box(679,136,102,67,'#172532',14,'#526a77');
  if(!s.leakSealed){
    circle(730,168,4,'#060d16');circle(730,168,6,'#21323e');circle(730,168,3,'#060d16');
    if(s.sealProgress>.5)box(711,160,38,16,'#d6a55b',3);
    for(let i=0;i<13;i++){const q=(time*.7+i/13)%1;c.globalAlpha=(1-q)*.55;line([[733+q*51,162+q*26+i%3*5],[746+q*50,160+q*28+i%3*5]],'#d4e5e9',1.5);}c.globalAlpha=1;
    circle(773,142,4,'#f39c74');
  }else{box(703,147,55,43,'#b9bdad',8,'#d4d7c7');box(699,153,63,7,'#d6a55b',2);box(699,178,63,7,'#d6a55b',2);line([[716,172],[725,179],[744,159]],'#4a614d',3);}
  text(s.leakSealed?'SEALED':'HULL SEAL',730,127,10,s.leakSealed?'#87d5b5':'#dcac91');
  // Generator: water flows towards a bright oxygen chamber.
  box(678,278,112,80,'#122330',16,'#526b76');
  box(690,288,33,56,'#233f4b',10);box(696,339-s.water*.43,21,s.water*.43,'#6bafd4',6);
  box(736,290,40,52,s.mode==='oxygen'?'#347575':'#2b4a50',10,'#6caaa8');
  text('O₂',756,323,18,s.mode==='oxygen'?'#b4fff0':'#8bb5b5');
  if(s.mode==='oxygen')for(let i=0;i<5;i++)circle(745+i*5,337-(time*16+i*11)%37,1.8,'#bbffe8');
  circle(735,354,9,s.mode==='oxygen'?'#78e6bf':'#537079');text('OXYGEN · OGA',735,273,10,'#a3c5cd');
  // Heater: wrap before powering. Warm fins visibly replace icy blue.
  box(417,277,106,82,'#172633',14,'#536b77');
  for(let i=0;i<5;i++){const color=s.mode==='heat'?'#e8a36f':s.insulationFixed?'#898d80':'#72a1b6';box(432+i*15,292,9,44,color,4);}
  if(!s.insulationFixed){line([[418,283],[432,288],[423,300]],'#c4e5f3',3);line([[508,330],[515,338],[502,344]],'#c4e5f3',3);}
  else{box(422,281,96,8,'#c6ad75',3);box(422,340,96,8,'#c6ad75',3);for(let i=0;i<3;i++)line([[425,282+i*2],[515,282+i*2]],'#e1d6b7',.8);}
  circle(470,354,9,s.mode==='heat'?'#f5b478':'#546c75');text('HEAT',470,270,10,'#a3c5cd');
  // Hatch and reassuring suit-safe lighting.
  box(825,391,53,83,'#0a141f',14,'#527180');box(833,398,37,69,s.allStable?'#245950':'#263b48',10);
  circle(850,424,9,s.allStable?'#9ae2b4':'#778e9a');line([[843,449],[857,449]],s.allStable?'#9ae2b4':'#6d8490',3);
  text('CREW',852,387,9,'#93a9b7');
  box(102,478,755,4,s.allStable?'#7ce0b0':s.leakSealed?'#5ab9c0':'#c6795f',2);
  // One world-space objective marker, not a checklist overlay.
  const target=!s.leakSealed?(s.patchCarried?'leak':'patchkit'):!s.pressureRestored?'pressureStation':s.oxygen<76?'oxygen':!s.insulationFixed||s.temperature<72?'heater':'exit';
  const o=LEAK_OBJECTS[target];
  if(s.phase!=='complete'&&Math.hypot(player.x-o.x,player.y-o.y)>65){c.globalAlpha=.65+.25*Math.sin(time*3);line([[o.x-5,o.y-81],[o.x,o.y-75],[o.x+5,o.y-81]],'#ead39a',3);c.globalAlpha=1;}
  // Only the relevant condition appears above the cabin.
  const value=!s.leakSealed||!s.pressureRestored?s.pressure:s.oxygen<76?s.oxygen:s.temperature;
  const label=!s.leakSealed||!s.pressureRestored?'CABIN PRESSURE':s.oxygen<76?'OXYGEN':'WARMTH';
  text('05  /  A LITTLE BREATHING ROOM',80,45,11,'#8a9caa','left');
  text(label,80,71,10,'#b5c8cc','left');smallbar(207,65,value,s.allStable?'#98ddba':label==='WARMTH'?'#e9b18a':'#8ed0ce',148);
  if(s.prompt&&Math.hypot(player.x-735,player.y-350)<65){meter(682,389,s.water,'#7fbdd7','WATER');meter(682,407,s.battery,'#e6bf75','POWER');}
  else if(s.prompt&&Math.hypot(player.x-470,player.y-350)<65)meter(425,394,s.battery,'#e6bf75','POWER');
  if(s.sealProgress>0&&!s.leakSealed){c.beginPath();c.arc(730,172,35,-Math.PI/2,-Math.PI/2+Math.PI*2*s.sealProgress/1.8);c.strokeStyle='#f1d397';c.lineWidth=4;c.stroke();}
  if(s.heaterProgress>0&&!s.insulationFixed){c.beginPath();c.arc(470,319,48,-Math.PI/2,-Math.PI/2+Math.PI*2*s.heaterProgress/1.5);c.strokeStyle='#f1d397';c.lineWidth=4;c.stroke();}
  // Soft cold edge treatment, not a screen-covering alarm.
  if(s.temperature<40){c.strokeStyle='#9bc6d51b';c.lineWidth=9;c.strokeRect(4,4,952,532);}
  c.restore();
}
