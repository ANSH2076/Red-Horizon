function line(c,a,b,color,width=2){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function text(c,value,x,y,size,color){c.font=`700 ${size}px 'Nunito', sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(value,x,y);}

// World-space lane only. The host retains its actors, warning text and local
// retry handling. Rendering never advances or repairs challenge state.
export function drawRouteChallenge(c,s,time=0){
  if(!s?.enabled)return;
  c.save();c.lineCap='round';c.lineJoin='round';
  // A filled corridor and two cyan edges show the actual permitted width.
  for(const [from,to]of s.segments){
    const a=s.points[from],b=s.points[to],dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    if(!length)continue;
    line(c,a,b,'#7fcbd022',s.halfWidth*2);
    const nx=-dy/length*s.halfWidth,ny=dx/length*s.halfWidth;
    for(const sign of [-1,1])line(c,{x:a.x+nx*sign,y:a.y+ny*sign},{x:b.x+nx*sign,y:b.y+ny*sign},'#9be7df99',1.8);
    c.setLineDash([7,12]);line(c,a,b,'#e4f4d95c',1.5);c.setLineDash([]);
    // Static arrows make the lane legible without relying on color or motion.
    for(let d=55;d<length-25;d+=110){
      const x=a.x+dx*d/length,y=a.y+dy*d/length;
      const back={x:x-dx/length*6,y:y-dy/length*6};
      line(c,{x:back.x-dy/length*4,y:back.y+dx/length*4},{x,y},'#e8edcf99',1.5);
      line(c,{x:back.x+dy/length*4,y:back.y-dx/length*4},{x,y},'#e8edcf99',1.5);
    }
  }
  // Rounded ends match the nearest-segment distance used by the model.
  for(let i=0;i<s.points.length;i++){
    const p=s.points[i],degree=s.segments.filter(edge=>edge.includes(i)).length;
    if(degree===1){c.beginPath();c.arc(p.x,p.y,s.halfWidth,0,Math.PI*2);c.strokeStyle='#9be7df66';c.lineWidth=1.8;c.stroke();}
    c.beginPath();c.arc(p.x,p.y,3,0,Math.PI*2);c.fillStyle='#c8eee3b0';c.fill();
  }
  const label=s.phase==='surface'?{x:510,y:420}:{x:480,y:180};
  c.fillStyle='#153d43b8';const width=s.phase==='surface'?175:170;c.fillRect(label.x-width/2,label.y-11,width,22);
  text(c,s.label,label.x,label.y,12,'#d7f0df');
  if(s.warning&&s.position){
    const color=s.onRoute?'#b8dfb4':'#f0c58a';
    const x=s.position.x,y=s.position.y+7;
    c.beginPath();c.arc(x,y,22,0,Math.PI*2);c.strokeStyle='#24343be0';c.lineWidth=5;c.stroke();
    c.beginPath();c.arc(x,y,22,-Math.PI/2,-Math.PI/2+Math.PI*2*s.progress);c.strokeStyle=color;c.lineWidth=3;c.stroke();
    text(c,s.onRoute?'CLEARING':'RETURN',x+54,y-2,10,color);
    if(!s.onRoute)text(c,'TO LANE',x+54,y+11,10,color);
    if(!s.onRoute&&s.nearest){c.setLineDash([4,6]);line(c,s.position,s.nearest,'#f0c58ac0',2);c.setLineDash([]);}
  }
  c.restore();
}
