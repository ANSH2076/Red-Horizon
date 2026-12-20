// Fictional servo camera: pixels and lock time are training controls, not
// orbital ephemerides, an RF link budget or a calibrated pointing solution.
export function createRelayCamera(){return {kind:'relay',title:'Our relay, up there',time:0,paused:false,completed:false,progress:0,mistakes:0,feedback:'Aim the dish at the relay.',feedbackTime:4,cursor:{x:380,y:340},desired:{x:380,y:340},target:{x:665,y:195},steady:0};}
export function updateRelayCamera(c,dt,input={}){
 if(c.paused||c.completed||!Number.isFinite(dt)||dt<=0)return c;
 const step=Math.min(dt,.05);c.time+=step;c.feedbackTime=Math.max(0,c.feedbackTime-step);
 const p=input.pointer,dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up);
 if(p?.pressed&&Number.isFinite(p.x)&&Number.isFinite(p.y)){c.desired.x=Math.max(100,Math.min(860,p.x));c.desired.y=Math.max(125,Math.min(410,p.y));}
 if(dx||dy){c.desired.x=Math.max(100,Math.min(860,c.desired.x+dx*220*step));c.desired.y=Math.max(125,Math.min(410,c.desired.y+dy*220*step));}
 const x=c.desired.x-c.cursor.x,y=c.desired.y-c.cursor.y,d=Math.hypot(x,y),move=Math.min(d,300*step);
 if(d>0){c.cursor.x+=x/d*move;c.cursor.y+=y/d*move;}
 const locked=Math.hypot(c.cursor.x-c.target.x,c.cursor.y-c.target.y)<=48;
 c.steady=locked?Math.min(.55,c.steady+step):0;c.progress=c.steady/.55;
 if(c.progress>=1-1e-8){c.progress=1;c.completed=true;c.feedback='Relay locked. Earth can hear us.';}
 return c;
}
export function drawRelayCamera(c,s,{reducedMotion=false}={}){
 c.fillStyle='#122a3b';c.fillRect(0,0,960,540);
 const gradient=c.createLinearGradient(0,90,0,480);gradient.addColorStop(0,'#1b314a');gradient.addColorStop(.7,'#786273');gradient.addColorStop(1,'#c68c70');c.fillStyle=gradient;c.fillRect(45,100,870,360);
 for(let i=0;i<38;i++){c.fillStyle='#e4dfd3';c.fillRect(65+(i*131)%825,115+(i*73)%240,i%5?1:2,1);}
 c.fillStyle='#8d6261';c.beginPath();c.moveTo(45,440);c.lineTo(160,357);c.lineTo(285,417);c.lineTo(450,360);c.lineTo(580,430);c.lineTo(740,375);c.lineTo(915,435);c.lineTo(915,460);c.lineTo(45,460);c.fill();
 const t=s.target;c.fillStyle='#d5d5bf';c.fillRect(t.x-14,t.y-10,28,20);c.fillStyle='#6688a2';c.fillRect(t.x-57,t.y-17,35,34);c.fillRect(t.x+22,t.y-17,35,34);
 c.strokeStyle='#b4d2d0';c.lineWidth=2;for(const side of [-1,1]){const left=t.x+side*22-(side<0?35:0);for(let i=1;i<3;i++){c.beginPath();c.moveTo(left+i*12,t.y-17);c.lineTo(left+i*12,t.y+17);c.stroke();}}
 c.strokeStyle='#9acfc9';c.lineWidth=3;c.beginPath();c.arc(t.x,t.y,71+(reducedMotion?0:Math.sin(s.time*2)*3),0,Math.PI*2);c.stroke();
 const p=s.cursor;c.strokeStyle=s.progress?'#b8e1bb':'#efc18c';c.lineWidth=3;c.beginPath();c.arc(p.x,p.y,24,0,Math.PI*2);c.moveTo(p.x-44,p.y);c.lineTo(p.x+44,p.y);c.moveTo(p.x,p.y-44);c.lineTo(p.x,p.y+44);c.stroke();
 c.strokeStyle='#c6c6b2';c.lineWidth=8;c.beginPath();c.moveTo(160,455);c.lineTo(160+(p.x-480)*.08,414-(400-p.y)*.06);c.stroke();
 c.font="700 29px 'Nunito', sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillStyle='#efe8d0';c.fillText('DISH CAMERA',480,54);
 c.font="600 20px 'Nunito', sans-serif";c.fillText(s.completed?'Earth link ready.':'Aim toward the relay · Arrows or click',480,500);
 c.fillStyle='#294657';c.fillRect(330,523,300,6);c.fillStyle='#a2d6c3';c.fillRect(330,523,300*s.progress,6);
}
