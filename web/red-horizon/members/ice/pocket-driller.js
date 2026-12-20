// Original Mars drilling simulation. All pockets, credits and rates are fictional.
export const DRILL_BOUNDS=Object.freeze({left:40,right:920,top:180,bottom:474,surfaceY:166});
export const DRILL_BORE_RADIUS=26;
export const DRILL_START_BUDGET=200;
export const DRILL_SCAN_LIMIT=1;
export const DRILL_COSTS=Object.freeze({rig:0,scan:0,pipeBase:5,pipePerPixel:.1});
export const DRILL_UI=Object.freeze({
  rig:Object.freeze({x:40,y:96,w:104,h:34,label:'BASE'}),
  scan:Object.freeze({x:156,y:96,w:104,h:34,label:'SCAN FREE'}),
  pipe:Object.freeze({x:272,y:96,w:104,h:34,label:'PIPE'}),
  retry:Object.freeze({x:652,y:96,w:118,h:34,label:'R RETRY'}),
  leave:Object.freeze({x:792,y:96,w:128,h:34,label:'E LEAVE'})
});
const baseNode=()=>({id:0,x:480,y:166,rig:true,drilled:true,parent:null});
const EPS=1e-7;
const clean=n=>Math.max(0,n);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function randomFor(seed) {let n=seed|0;return()=>{n=(Math.imul(n,1664525)+1013904223)|0;return (n>>>0)/4294967296;};}
export function createDrillState({seed=7,power=32}={}) {
  seed=Number.isFinite(seed)?seed|0:7;
  const random=randomFor(seed), jitter=()=>Math.round((random()-.5)*20);
  const layout=[['shallow-west',160,245,32,23,1.6],['shallow-mid',390,266,38,25,2.4],
    ['shallow-east',685,235,34,23,1.4],['deep-west',260,412,51,29,4],
    ['deep-mid',535,416,52,29,4.5],['deep-east',820,402,43,28,3.2]];
  const pockets=layout.map(([id,x,y,rx,ry,capacity])=>({id,x:x+jitter(),y:y+jitter(),rx,ry,capacity,remaining:capacity,known:false,connected:false}));
  const rocks=[['west-rock',310,326,60,32],['mid-rock',650,334,52,33],['east-rock',795,280,29,22]]
    .map(([id,x,y,rx,ry])=>({id,x:x+jitter(),y:y+jitter(),rx,ry,known:false}));
  return {seed,attempt:1,budget:DRILL_START_BUDGET,scansRemaining:DRILL_SCAN_LIMIT,status:'survey',collected:0,goal:7,power:Number.isFinite(power)?clamp(power,0,32):32,
    tool:'pipe',cursor:{x:480,y:260},selectedNode:0,nodes:[baseNode()],pipes:[],pockets,rocks,scans:[],notes:[],activeBore:null,
    message:'Base ready. Route pipes through the ground to find ice. You have 1 free scan.',exitRequested:false,accepted:false,
    paused:false,time:0,interactionHeld:false,pointerHeld:false,lastPointer:null};
}
function contact(a,b,e) {
  const dx=(b.x-a.x)/e.rx,dy=(b.y-a.y)/e.ry,x=(a.x-e.x)/e.rx,y=(a.y-e.y)/e.ry;
  const c=x*x+y*y-1;
  if(c<=0)return 0;
  const aa=dx*dx+dy*dy;if(aa<EPS)return null;
  const bb=2*(x*dx+y*dy),d=bb*bb-4*aa*c;if(d<0)return null;
  const t=(-bb-Math.sqrt(d))/(2*aa);
  return t>=0&&t<=1?t:null;
}
function reveal(s,x,y,radius,kind) {
  // Thin bore notes are sampled at spaced points, keeping save files compact.
  const last=s.notes.at(-1);
  if(kind==='scan'||!last||last.kind!==kind||Math.hypot(last.x-x,last.y-y)>12) s.notes.push({x,y,radius,kind});
  for(const e of [...s.pockets,...s.rocks]){
    const dx=Math.max(0,Math.abs(e.x-x)-e.rx),dy=Math.max(0,Math.abs(e.y-y)-e.ry);
    if(Math.hypot(dx,dy)<=radius)e.known=true;
  }
}
function refresh(s) {
  if(s.collected>=s.goal-EPS){s.collected=s.goal;s.status='ready';s.message='VICTORY! Sufficient water has been obtained. Press E to continue.';return;}
  if(s.activeBore!==null){s.status='drilling';return;}
  if(s.pockets.some(p=>p.connected&&p.remaining>EPS)&&s.power>EPS){s.status='pumping';return;}
  const minimum=6.6;
  s.status=s.budget<minimum-EPS?'exhausted':'survey';
  if(s.status==='exhausted')s.message='Planning credits used. R retries with your map notes and collected ice.';
  else if(s.power<=EPS)s.message='Battery empty. Choose Leave, charge at crew water, then return.';
}
export function retryDrill(s) {
  if(s.paused || s.collected>=s.goal-EPS)return s;
  s.attempt++;s.budget=DRILL_START_BUDGET;s.scansRemaining=DRILL_SCAN_LIMIT;s.nodes=[baseNode()];s.pipes=[];s.selectedNode=0;s.activeBore=null;
  s.pockets.forEach(p=>p.connected=false);s.tool='pipe';s.exitRequested=false;s.accepted=false;
  s.interactionHeld=false;s.pointerHeld=false;s.message=`Attempt ${s.attempt}. Your discoveries and collected ice are safe.`;
  refresh(s);return s;
}
function leave(s) {s.exitRequested=true;s.accepted=s.collected>=s.goal-EPS;return {handled:true,action:s.accepted?'accept':'leave'};}
function pointIn(p,b){return p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h;}
export function interactDrill(s,point) {
  if(s.paused||s.exitRequested||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return {handled:false,action:''};
  const {x,y}=point;
  for(const [id,b] of Object.entries(DRILL_UI))if(pointIn(point,b)){
    if(id==='leave')return leave(s);
    if(id==='retry'){retryDrill(s);return {handled:true,action:'retry'};}
    if(id==='rig'){s.selectedNode=0;s.tool='pipe';s.message='Base selected. Choose a pipe route underground.';return {handled:true,action:'base-selected'};}
    s.tool=id;s.message=id==='scan'?(s.scansRemaining?'One free scan. Choose ground to scan.':'Scan used. Explore with pipes or retry.'):'Choose a joint, then choose where its next pipe ends.';
    return {handled:true,action:'tool-'+id};
  }
  if(s.collected>=s.goal-EPS)return leave(s);
  const hint=message=>{s.message=message;return {handled:true,action:'hint'};};
  if(x<40||x>920||y<140||y>474)return {handled:false,action:''};
  if(s.tool==='pipe')return extendPipe(s,{x,y},hint);
  if(y<180)return hint('Choose a point below the surface.');
  if(s.tool==='scan'){
    if(s.scansRemaining<=0)return hint('Scan used. Follow your pipes, or R for a new attempt.');
    s.scansRemaining--;
    s.scans.push({x,y,radius:72});reveal(s,x,y,72,'scan');
    s.message='Scan added to your map. Blue is ice. Dark stone blocks pipes.';refresh(s);return {handled:true,action:'scanned'};
  }
  return extendPipe(s,{x,y},hint);
}
function extendPipe(s,target,hint) {
  // Surface joints can be selected too, even though new endpoints must be underground.
  const node=s.nodes.filter(n=>n.drilled&&Math.hypot(n.x-target.x,n.y-target.y)<=18).sort((a,b)=>Math.hypot(a.x-target.x,a.y-target.y)-Math.hypot(b.x-target.x,b.y-target.y))[0];
  if(node){s.selectedNode=node.id;s.message='Joint selected. Choose the next pipe endpoint.';return {handled:true,action:'node-selected'};}
  if(target.y<180)return hint('Choose a point below the surface.');
  if(s.activeBore!==null)return hint('Let this pipe reach its joint first.');
  const from=s.nodes.find(n=>n.id===s.selectedNode&&n.drilled);
  if(!from)return hint('Place a rig, or select one of your pipe joints.');
  const length=Math.hypot(target.x-from.x,target.y-from.y);
  if(length<16)return hint('Choose a point a little farther from the joint.');
  const quote=5+length*.1;
  if(quote>s.budget+EPS)return hint(`That route needs ${Math.ceil(quote)} credits. Choose a shorter pipe or retry.`);
  let fraction=1,hit=null;
  for(const rock of s.rocks){const t=contact(from,target,rock);if(t!==null&&t<fraction){fraction=t;hit=rock;}}
  // Stop a pixel before stone, so the resulting joint can branch around it.
  fraction=Math.max(0,fraction-(hit?1/length:0));
  const end={x:from.x+(target.x-from.x)*fraction,y:from.y+(target.y-from.y)*fraction};
  const actual=Math.hypot(end.x-from.x,end.y-from.y);
  if(actual<1)return hint('Stone is against this joint. Branch away from it.');
  const to={id:s.nodes.length,x:end.x,y:end.y,parent:from.id,rig:false,drilled:false};
  const pipe={id:s.pipes.length,from:from.id,to:to.id,x1:from.x,y1:from.y,x2:end.x,y2:end.y,
    length:actual,progress:0,blocked:hit!==null,rockId:hit?.id??null};
  s.nodes.push(to);s.pipes.push(pipe);s.budget=clean(s.budget-(5+actual*.1));s.activeBore=pipe.id;
  s.message='Drill running. Your completed pipes pump automatically.';refresh(s);return {handled:true,action:'pipe-started'};
}
export function updateDrill(s,dt,input={}) {
  if(s.paused||s.exitRequested||!Number.isFinite(dt)||dt<=0)return s;
  dt=Math.min(dt,.25);s.time=clean(s.time+dt);
  const pointer=input.pointer,validPointer=pointer&&Number.isFinite(pointer.x)&&Number.isFinite(pointer.y);
  if(validPointer){
    const moved=!s.lastPointer||pointer.x!==s.lastPointer.x||pointer.y!==s.lastPointer.y;
    if(moved||pointer.pressed)s.cursor={x:clamp(pointer.x,24,936),y:clamp(pointer.y,96,505)};
    s.lastPointer={x:pointer.x,y:pointer.y};
  }
  const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up),scale=Math.hypot(dx,dy)||1;
  s.cursor.x=clamp(s.cursor.x+dx/scale*240*dt,24,936);s.cursor.y=clamp(s.cursor.y+dy/scale*240*dt,96,505);
  const press=Boolean(input.interact),pointerPress=Boolean(validPointer&&pointer.pressed);
  if(pointerPress&&!s.pointerHeld)interactDrill(s,s.cursor);
  else if(press&&!s.interactionHeld){
    if(s.collected>=s.goal-EPS)leave(s);
    else interactDrill(s,s.cursor);
  }
  s.pointerHeld=pointerPress;s.interactionHeld=press;
  if(s.exitRequested)return s;
  if(s.activeBore!==null){
    const p=s.pipes.find(p=>p.id===s.activeBore);
    p.progress=Math.min(1,p.progress+160*dt/p.length);
    const x=p.x1+(p.x2-p.x1)*p.progress,y=p.y1+(p.y2-p.y1)*p.progress;
    reveal(s,x,y,DRILL_BORE_RADIUS,'bore');
    if(p.progress>=1){
      s.nodes[p.to].drilled=true;s.selectedNode=p.to;s.activeBore=null;
      if(p.blocked){s.rocks.find(r=>r.id===p.rockId).known=true;s.message='Stone stopped the drill. Branch around it. Your map remembers.';}
      for(const pocket of s.pockets)if(contact({x:p.x1,y:p.y1},{x:p.x2,y:p.y2},pocket)!==null){pocket.known=true;pocket.connected=true;}
    }
  }
  const connected=s.pockets.filter(p=>p.connected&&p.remaining>EPS),rigs=s.nodes.filter(n=>n.rig).length;
  let flow=Math.min(s.power,s.goal-s.collected,rigs*.8*dt,connected.reduce((sum,p)=>sum+p.remaining,0));
  const extracted=flow;
  // Share the rig's finite flow across branches; depleted pockets release their share.
  for(let i=0;i<connected.length&&flow>EPS;i++){
    const p=connected[i],amount=Math.min(p.remaining,flow/(connected.length-i));
    p.remaining=clean(p.remaining-amount);flow-=amount;
  }
  const used=clean(extracted-flow);
  s.collected=clean(s.collected+used);s.power=clean(s.power-used);
  refresh(s);return s;
}
