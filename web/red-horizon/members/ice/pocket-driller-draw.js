import {DRILL_BOUNDS,DRILL_UI,DRILL_COSTS,DRILL_BORE_RADIUS,DRILL_START_BUDGET,DRILL_SCAN_LIMIT} from './pocket-driller.js';

// Original equipment and invented geology. The host supplies input and owns the actor.
export function drawDrill(ctx,s,time=s.time) {
  const c=ctx,b=DRILL_BOUNDS,ready=s.collected>=s.goal;
  const box=(x,y,w,h,color,r=6,stroke=null)=>{
    c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}
  };
  const text=(value,x,y,size=15,color='#f1ece1',align='left')=>{
    c.font=`600 ${size}px 'Nunito', sans-serif`;c.textAlign=align;c.fillStyle=color;c.fillText(String(value),x,y);
  };
  const line=(x1,y1,x2,y2,color,width=2)=>{
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const ellipse=(x,y,rx,ry,color,stroke=null)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
  };
  const meter=(x,label,value,max,color)=>{
    text(label,x,25,12,color);text(`${Math.floor(value*10)/10} / ${max}`,x,49,21);
    box(x,60,118,6,'#33424a',3);if(value>0)box(x,60,118*Math.min(1,value/max),6,color,3);
  };
  c.save();c.globalAlpha=1;c.setLineDash([]);
  const sky=c.createLinearGradient(0,0,0,180);sky.addColorStop(0,'#1d3040');sky.addColorStop(1,'#ae795f');
  c.fillStyle=sky;c.fillRect(0,0,960,540);
  ellipse(889,147,19,19,'#e6bd8c');
  c.fillStyle='#775a51';c.beginPath();c.moveTo(0,163);c.lineTo(105,138);c.lineTo(195,156);
  c.lineTo(375,143);c.lineTo(540,162);c.lineTo(730,146);c.lineTo(960,166);c.lineTo(960,190);c.lineTo(0,190);c.fill();
  box(b.left,b.surfaceY,b.right-b.left,b.bottom-b.surfaceY,'#3b383a',0);
  box(b.left,b.top,b.right-b.left,b.bottom-b.top,'#252c34',0);
  line(b.left,b.surfaceY,b.right,b.surfaceY,'#d3a27b',4);

  c.save();c.beginPath();c.rect(b.left,b.surfaceY,b.right-b.left,b.bottom-b.surfaceY);c.clip();
  // Keep prior bore exploration visible, including saves made with the old narrow radius.
  for(const zone of s.notes){
    const radius=zone.kind==='bore'?Math.max(zone.radius,DRILL_BORE_RADIUS):zone.radius;
    ellipse(zone.x,zone.y,radius,radius,zone.kind==='scan'?'#4c4b4b':'#514844');
    if(zone.kind==='scan'){
      c.setLineDash([3,7]);c.beginPath();c.arc(zone.x,zone.y,radius,0,Math.PI*2);
      c.strokeStyle='#82909177';c.lineWidth=1;c.stroke();c.setLineDash([]);
    }
  }
  // Reveal the entire traversed corridor, independent of sampled note spacing.
  c.save();c.lineCap='round';
  for(const p of s.pipes){
    const progress=Math.max(0,Math.min(1,p.progress));
    if(progress<=0)continue;
    line(p.x1,p.y1,p.x1+(p.x2-p.x1)*progress,p.y1+(p.y2-p.y1)*progress,'#514844',DRILL_BORE_RADIUS*2);
  }
  c.restore();
  for(const rock of s.rocks){
    if(!rock.known)continue;
    ellipse(rock.x,rock.y,rock.rx,rock.ry,'#77726c','#bbb3a3');
    line(rock.x-rock.rx*.48,rock.y-rock.ry*.3,rock.x+rock.rx*.2,rock.y+rock.ry*.3,'#504e4b',3);
    if(rock.rx>=27)text('ROCK',rock.x,rock.y+5,12,'#f2e7d5','center');
  }
  for(const p of s.pockets){
    if(!p.known)continue;
    const fraction=Math.max(0,Math.min(1,p.remaining/p.capacity));
    ellipse(p.x,p.y,p.rx,p.ry,'#1d4a63','#9ed9e8');
    if(fraction>0){
      c.save();c.beginPath();c.ellipse(p.x,p.y,p.rx-2,p.ry-2,0,0,Math.PI*2);c.clip();
      c.fillStyle=p.connected?'#69cbe4':'#4da1cb';
      c.fillRect(p.x-p.rx,p.y+p.ry-2*p.ry*fraction,p.rx*2,p.ry*2);c.restore();
    }
    text(p.remaining>.01?`ICE ${Math.ceil(p.remaining*10)/10}`:'EMPTY',p.x,p.y+4,12,'#f2fdff','center');
  }
  // Show traversed pipe only. Its future endpoint may encode hidden stone.
  const flowing=s.power>0&&s.pockets.some(p=>p.known&&p.connected&&p.remaining>0);
  for(const p of s.pipes){
    const progress=Math.max(0,Math.min(1,p.progress));
    const x=p.x1+(p.x2-p.x1)*progress,y=p.y1+(p.y2-p.y1)*progress;
    const impact=p.blocked&&progress>=1;
    line(p.x1,p.y1,x,y,'#102733',9);line(p.x1,p.y1,x,y,impact?'#d6a678':'#c4c6af',5);
    if(progress>=1&&flowing){c.setLineDash([3,13]);c.lineDashOffset=-time*20;line(x,y,p.x1,p.y1,'#84e3ef',3);c.setLineDash([]);c.lineDashOffset=0;}
    if(s.activeBore===p.id&&progress<1){
      ellipse(x,y,6+Math.sin(time*12)*1.5,6,'#ffe0a5');
      line(x-9,y,x+9,y,'#fff2ce',1);line(x,y-9,x,y+9,'#fff2ce',1);
    }
    if(impact){line(x-5,y-5,x+5,y+5,'#ffd39b',3);line(x-5,y+5,x+5,y-5,'#ffd39b',3);}
  }
  if(s.tool==='pipe'&&s.selectedNode!==null){
    const node=s.nodes.find(n=>n.id===s.selectedNode);
    if(node){c.setLineDash([5,6]);line(node.x,node.y,s.cursor.x,s.cursor.y,'#ffe2a78c',2);c.setLineDash([]);}
  }
  for(const n of s.nodes){
    if(n.rig)continue;
    if(n.drilled)ellipse(n.x,n.y,n.id===s.selectedNode?7:4,n.id===s.selectedNode?7:4,'#e3e3c6','#243842');
  }
  c.restore();

  for(const n of s.nodes){
    if(!n.rig)continue;
    // Original lunar habitat-style base: pressure dome, airlock and solar wing.
    const floor=b.surfaceY-5;
    box(n.x-48,floor-1,100,10,'#68747c',4,'#c5cecc');
    c.beginPath();c.ellipse(n.x,floor,44,32,0,Math.PI,Math.PI*2);c.closePath();
    const hull=c.createLinearGradient(0,floor-32,0,floor);
    hull.addColorStop(0,'#f0ede1');hull.addColorStop(.5,'#b6c4c6');hull.addColorStop(1,'#7d909a');
    c.fillStyle=hull;c.fill();c.strokeStyle='#e6e6d7';c.lineWidth=2;c.stroke();
    c.beginPath();c.ellipse(n.x,floor,22,32,0,Math.PI,Math.PI*2);
    c.strokeStyle='#6e838d';c.lineWidth=1.5;c.stroke();
    line(n.x,floor-30,n.x,floor-2,'#6e838d',1.5);
    for(const [dx,dy] of [[-20,-12],[0,-15],[20,-12]]){
      ellipse(n.x+dx,floor+dy,7,5,'#213e55','#e9ebdb');
      line(n.x+dx-3,floor+dy-2,n.x+dx+2,floor+dy-2,'#83cadb',1.5);
    }
    // Attached airlock connects the habitat to the ice-processing tank.
    box(n.x+40,floor-17,28,19,'#c6cec8',5,'#e5e7d9');
    box(n.x+49,floor-13,12,14,'#334f60',3);
    ellipse(n.x+55,floor-9,3,2,'#8fcdd6');
    line(n.x+68,floor-5,n.x+72,floor-5,'#bdcfca',4);
    // Compact photovoltaic wing and local antenna make the base readable at this scale.
    box(n.x-79,floor-18,27,17,'#244963',2,'#a0b7c0');
    for(let i=1;i<3;i++)line(n.x-79+i*9,floor-17,n.x-79+i*9,floor-2,'#7099ae',1);
    line(n.x-78,floor-10,n.x-53,floor-10,'#7099ae',1);
    line(n.x-66,floor,n.x-66,floor+5,'#acb5ae',3);
    line(n.x+27,floor-27,n.x+27,floor-45,'#d3dad6',2);
    c.beginPath();c.arc(n.x+27,floor-46,7,Math.PI*.1,Math.PI*.9);
    c.strokeStyle='#dae3dc';c.lineWidth=2;c.stroke();
    // The underground pipe still starts at the original central connection.
    line(n.x,floor+2,n.x,b.surfaceY+3,'#bddbd8',6);
    ellipse(n.x,b.surfaceY,4,3,'#77c9dc');
    if(n.id===s.selectedNode)box(n.x-83,floor-55,233,64,'#ffffff00',8,'#ffe4a4');
  }
  // A compact surface tank mirrors the banked inventory without hiding geology.
  box(552,139,73,26,'#203c4a',7,'#b4c7bd');
  if(s.collected>0)box(555,142,67*Math.min(1,s.collected/s.goal),20,'#5caec8',5);
  text('ICE TANK',588,157,10,'#f2fdff','center');

  box(0,0,960,87,'#142731',0);
  text('ICE BELOW',40,33,27,'#f1d5a3');
  text(`PLAN ${s.attempt}   •   ICE SURVEY`,40,58,13,'#c6d4d4');
  meter(442,'ICE BANKED',s.collected,s.goal,'#88d9e9');
  meter(608,'PLANNING CREDITS',s.budget,DRILL_START_BUDGET,'#ebca8c');
  meter(774,'POWER',s.power,32,'#aee1bd');
  const labels={rig:'BASE',scan:`SCAN ${s.scansRemaining??DRILL_SCAN_LIMIT}/${DRILL_SCAN_LIMIT}`,pipe:'PIPE',retry:'RETRY  R',leave:ready?'ACCEPT  E':'LEAVE  E'};
  let hovered=null;
  for(const [id,u] of Object.entries(DRILL_UI)){
    const over=s.cursor.x>=u.x&&s.cursor.x<=u.x+u.w&&s.cursor.y>=u.y&&s.cursor.y<=u.y+u.h;
    if(over)hovered=id;
    const selected=s.tool===id;
    box(u.x,u.y,u.w,u.h,selected?'#d8bc80':'#213944',6,over?'#fff2cb':selected?'#f9e1aa':'#748c8d');
    text(labels[id]??u.label,u.x+u.w/2,u.y+u.h/2+5,14,selected?'#182c36':'#eff1dc','center');
  }
  // Short labels explain the palette as well as color does.
  text('UNEXPLORED',54,199,11,'#aab6bc');
  text('BLUE = ICE   •   GREY = ROCK',904,199,11,'#c8d5d3','right');

  const x=s.cursor.x,y=s.cursor.y;
  c.save();c.strokeStyle='#14242b';c.lineWidth=5;
  c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.stroke();
  c.strokeStyle='#fff0bb';c.lineWidth=2;c.stroke();
  for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]])line(x+dx*14,y+dy*14,x+dx*21,y+dy*21,'#fff0bb',2);
  c.restore();
  box(0,481,960,59,'#142731',0);
  const selected=s.nodes.find(n=>n.id===s.selectedNode);
  let hint=s.tool==='scan'?((s.scansRemaining??DRILL_SCAN_LIMIT)>0?'One free scan available. Choose ground to scan.':'Scan used. Pipes still explore ground.'):selected?'Choose a new pipe end. Branch from any finished joint.':'Choose the base or a finished joint to start a pipe.';
  if(hovered==='retry')hint='Retry keeps explored ground and banked ice. New layout costs credits again.';
  if(hovered==='leave')hint='Return to the water station. Banked ice goes with you.';
  if(ready)hint='Ice goal reached. Press E to accept and return to the water station.';
  if(s.paused)hint='Paused. Resume to continue planning.';
  text(String(s.message||hint).slice(0,105),40,503,15,'#f0e5cd');
  text(hint.slice(0,105),40,526,12,'#c2d1d2');
  text(ready?'E  ACCEPT':'WASD / ARROWS + E  •  CLICK   •   LEAVE ABOVE',920,82,10,ready?'#c0f0cc':'#b8c8c8','right');
  if(ready){
    c.fillStyle='#07131ddd';c.fillRect(0,87,960,453);
    box(190,176,580,240,'#183747',18,'#ecd08e');
    text('VICTORY',480,251,56,'#f8d891','center');
    text('Sufficient water has been obtained.',480,292,24,'#e4f2ec','center');
    box(350,326,260,52,'#e6c77e',9,'#fff0b8');
    text('CONTINUE · E',480,360,22,'#18313e','center');
  }
  c.restore();
}
