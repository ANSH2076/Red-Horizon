// Fictional boot dust / sample tracer rules, not contamination physics,
// astronaut health, radiation dose or a validated operations procedure.
// The parent owns pause/planning gates and restores its local checkpoint.
const PROFILES={normal:{halfWidth:42,grace:5},hard:{halfWidth:30,grace:3},extreme:{halfWidth:20,grace:1.7}};
const GRAPHS={
  surface:{
    points:[[150,400],[280,420],[760,420],[760,350],[800,265]],
    segments:[[0,1],[1,2],[2,3],[3,4]],label:'MARKED CARGO LANE'
  },
  explore:{
    points:[[280,180],[700,180],[730,280],[730,365],[730,405],[485,405],[485,320],
      [150,405],[485,450],[850,450],[110,190]],
    segments:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[5,7],[6,8],[8,9],[0,10]],
    label:'CLEAN SAMPLE LANE'
  }
};
export function createRouteChallenge(phase,difficulty='normal'){
  phase=typeof phase==='string'?phase:'';
  const profile=Object.hasOwn(PROFILES,difficulty)?PROFILES[difficulty]:PROFILES.normal;
  difficulty=Object.hasOwn(PROFILES,difficulty)?difficulty:'normal';
  const graph=Object.hasOwn(GRAPHS,phase)?GRAPHS[phase]:null;
  return {version:1,phase,difficulty,enabled:Boolean(graph),
    points:graph?graph.points.map(([x,y])=>({x,y})):[],segments:graph?graph.segments.map(edge=>[...edge]):[],
    label:graph?.label??'',...profile,warningDelay:.2,recoveryRate:2,
    outsideTime:0,warning:false,onRoute:true,status:'clear',nearest:null,position:null,
    distance:0,progress:0,time:0,resetRequested:false,
    message:graph?'Follow the marked lane.':'',
    notice:'Fictional boot dust and sample tracer. No health or radiation dose calculation.'};
}
function nearestPoint(s,player){
  let best=null;
  for(const [from,to]of s.segments){
    const a=s.points[from],b=s.points[to],dx=b.x-a.x,dy=b.y-a.y,lengthSquared=dx*dx+dy*dy;
    const t=lengthSquared?Math.max(0,Math.min(1,((player.x-a.x)*dx+(player.y-a.y)*dy)/lengthSquared)):0;
    const x=a.x+dx*t,y=a.y+dy*t,distance=Math.hypot(player.x-x,player.y-y);
    if(!best||distance<best.distance)best={x,y,distance};
  }
  return best;
}
export function updateRouteChallenge(s,dt,player,{active=true}={}){
  if(!active||!s.enabled||s.resetRequested||!Number.isFinite(dt)||dt<=0||
    !player||!Number.isFinite(player.x)||!Number.isFinite(player.y))return s;
  const nearest=nearestPoint(s,player);
  if(!nearest||!Number.isFinite(nearest.distance))return s;
  dt=Math.min(dt,.05);s.time=(s.time+dt)%120;
  s.position={x:player.x,y:player.y};s.nearest={x:nearest.x,y:nearest.y};s.distance=nearest.distance;
  s.onRoute=nearest.distance<=s.halfWidth+1e-9;
  s.outsideTime=s.onRoute?Math.max(0,s.outsideTime-dt*s.recoveryRate):Math.min(s.grace,s.outsideTime+dt);
  s.warning=s.outsideTime>=s.warningDelay-1e-9;
  s.progress=Math.max(0,Math.min(1,s.outsideTime/s.grace));
  if(s.outsideTime>=s.grace-1e-9){
    s.outsideTime=s.grace;s.progress=1;s.resetRequested=true;s.status='restart';
    s.message=s.phase==='surface'?'Boot dust reached the game limit. Restart this cargo section.':'Sample tracer reached the game limit. Restart this sample section.';
  }else if(s.onRoute){
    s.status=s.outsideTime>0?'recovering':'clear';
    s.message=s.outsideTime>0?'Back on the lane. The boot marks are clearing.':'Boots clear. Follow the marked lane.';
  }else{
    s.status=s.warning?'warning':'outside';
    s.message=s.warning
      ?s.phase==='surface'?'Dust on your boots. Return to the marked lane before this section restarts.':'Tracer on your boots. Return to the clean sample lane before this section restarts.'
      :'Step back onto the marked lane.';
  }
  return s;
}
