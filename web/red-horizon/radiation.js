// Direct-play chapter. The host owns astronaut movement, pause/retry and E edges.
// Alerts, walking speeds and elapsed story time are fictional game rules, not
// instrument readings, forecast durations, shielding factors or astronaut dose.
// Science provenance: rad-particles, rad-shelter and rad-ventilation in the
// radiation evidence ledger. DONKI flare classes never drive this local alert.
export const RADIATION_OBJECTS = Object.freeze(Object.fromEntries(Object.entries({
  monitor:{x:150,y:170},window:{x:355,y:155},workshop:{x:350,y:365},
  shelter:{x:625,y:315},mira:{x:150,y:365},nia:{x:440,y:440},ari:{x:810,y:425},
  vent:{x:815,y:175},headcount:{x:700,y:250},status:{x:655,y:145},exit:{x:880,y:470}
}).map(([id,p])=>[id,Object.freeze(p)])));
export const RADIATION_MONITOR_TARGETS=Object.freeze({
  monitor:Object.freeze({x:93,y:122,w:114,h:89,reach:90}),
  status:Object.freeze({x:607,y:109,w:96,h:78,reach:100})
});
export const RADIATION_SHELTER = Object.freeze({left:585,right:885,top:95,bottom:330});
export const RADIATION_BALANCE = Object.freeze({waitSeconds:8,crewSpeed:92,interactionRadius:60,maxStep:.1});
const CREW = [
  {id:'mira',name:'Emma',suit:'#d6c9ad',x:150,y:365,target:{x:630,y:230}},
  {id:'nia',name:'Chloe',suit:'#a8c4a2',x:440,y:440,target:{x:705,y:285}},
  {id:'ari',name:'Noah',suit:'#a9c9d0',x:810,y:425,target:{x:780,y:250}},
  {id:'leo',name:'Jack',suit:'#e6ad83',x:850,y:280,target:{x:850,y:280}}
];
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const inShelter=p=>Boolean(finitePoint(p)&&p.x>=585&&p.x<=885&&p.y>=95&&p.y<=330);
const crewInside=s=>s.crew.every(c=>c.called&&c.arrived&&inShelter(c));
const prepared=s=>s.monitorRead&&s.shelterChosen&&crewInside(s)&&s.ventilationChecked&&s.ventilationOn;
function say(s,text,priority=false){s.message=text;s.messageTime=priority?6:4;s.messagePriority=priority;}
function discover(s,id){if(!s.discoveries.includes(id))s.discoveries.push(id);}
function available(s,id){
  if(s.allClearRead)return id==='exit';
  if(id==='monitor')return !s.monitorRead;
  if(id==='status')return s.shelterChosen&&!s.allClearRead;
  if(id==='headcount')return !s.headcountConfirmed;
  if(id==='shelter')return !s.shelterChosen;
  if(id==='vent')return !s.ventilationChecked||!s.ventilationOn;
  return !s.crew.some(c=>c.id===id&&c.called);
}
function withinReach(player,id){
  const p=RADIATION_OBJECTS[id],reach=RADIATION_MONITOR_TARGETS[id]?.reach??RADIATION_BALANCE.interactionRadius;
  return finitePoint(player)&&Math.hypot(player.x-p.x,player.y-p.y)<=reach;
}
function nearest(s,player){
  if(!finitePoint(player))return null;
  const required=!s.monitorRead?'monitor':s.headcountConfirmed&&!s.allClearRead?'status':null;
  if(required&&available(s,required)&&withinReach(player,required))return required;
  return Object.entries(RADIATION_OBJECTS)
    .filter(([id])=>available(s,id)&&withinReach(player,id))
    .map(([id,p])=>({id,d:Math.hypot(player.x-p.x,player.y-p.y)}))
    .sort((a,b)=>a.d-b.d)[0]?.id??null;
}
function refresh(s,player){
  s.sheltered=inShelter(player);
  s.precautionsReady=Boolean(prepared(s)&&s.headcountConfirmed);
  if(s.complete){s.phase='complete';s.target=null;s.prompt=null;return s;}
  if(!s.monitorRead){s.phase='inspect';s.objective='Read the local particle monitor.';s.target='monitor';}
  else if(!s.shelterChosen){s.phase='shelter';s.objective='Find our planned protected storm room.';s.target='shelter';}
  else if(!crewInside(s)){
    s.phase='crew';
    const next=s.crew.find(c=>!c.called);
    s.objective=next?`Bring ${next.name} to the storm room. Everyone comes inside.`:'Crew on the way. Meet Jack at the air fan.';
    s.target=next?.id??'vent';
  }else if(!s.ventilationChecked||!s.ventilationOn){s.phase='systems';s.objective='Keep sealed-cabin air circulation running.';s.target='vent';}
  else if(!s.headcountConfirmed){s.phase='systems';s.objective='Join everyone inside. Confirm the crew check.';s.target='headcount';}
  else if(!s.alertEnded){
    s.phase='waiting';
    s.objective=s.sheltered?'Stay together. The local monitor is still watching.':'Come back inside while the local alert continues.';
    s.target=s.sheltered?'status':'headcount';
  }else if(!s.allClearRead){s.phase='all-clear';s.objective='The local monitor changed. Read its all-clear.';s.target='status';}
  else{s.phase='all-clear';s.objective='Walk through the glowing ice-supply hatch.';s.target='exit';}
  const id=nearest(s,player);
  const labels={
    monitor:s.monitorRead?'Local alert evidence':'Read particle monitor',window:'Check lookout room',workshop:'Check workshop',
    shelter:s.shelterChosen?'Planned storm room':'Choose storm room',vent:s.ventilationChecked?'Air circulation on':'Keep air circulating',
    headcount:s.headcountConfirmed?'Crew check complete':'Confirm everyone inside',
    status:s.allClearRead?'Alert ended':s.alertEnded?'Read local all-clear':'Check local monitor',
    exit:s.allClearRead?'Continue to ice supplies':'Finish the crew alert',mira:'Bring Emma inside',nia:'Bring Chloe inside',ari:'Bring Noah inside'
  };
  s.prompt=id&&!s.allClearRead?{key:'E',label:labels[id],x:RADIATION_OBJECTS[id].x,y:RADIATION_OBJECTS[id].y-60}:null;
  return s;
}
export function createRadiationState(){
  return refresh({
    phase:'inspect',paused:false,time:0,checkpoint:'arrival',complete:false,pointerHeld:false,
    monitorRead:false,shelterChosen:false,ventilationOn:true,ventilationChecked:false,
    headcountConfirmed:false,waitTime:0,alertStatus:'unread',alertEnded:false,allClearRead:false,
    sheltered:false,precautionsReady:false,
    crew:CREW.map(c=>({...c,target:{...c.target},called:c.id==='leo',arrived:c.id==='leo',route:0})),
    flags:{radiationShelterChosen:false,radiationCrewGathered:false,radiationVentilationKept:false,radiationAlertResolved:false,radiationMissionComplete:false},
    discoveries:[],target:'monitor',objective:'',prompt:null,
    message:'SIMULATED PARTICLE ALERT. Read the local monitor. This is separate from the dusty panels.',messageTime:4,messagePriority:false
  });
}
export function interactRadiation(s,player){
  return interactObject(s,player,nearest(s,player));
}
function interactObject(s,player,id){
  if(s.paused||s.complete)return {handled:false,action:''};
  if(!id)return {handled:false,action:''};
  let action='hint';
  if(id==='monitor'){
    if(!s.monitorRead){
      s.monitorRead=true;s.alertStatus='elevated';s.checkpoint='monitor-read';action='monitor-read';discover(s,'rad-particles');
      say(s,'Noah: This simulated local particle alert is separate from the dust. Find our planned storm room.');
    }else say(s,'Local particle alert, not a dust warning. An archived solar flare is context, not a Mars forecast.');
  }else if(!s.monitorRead)say(s,'Read the local particle monitor first. The view outside cannot replace its evidence.',true);
  else if(id==='window'){
    action='wrong-room';say(s,'Emma: A clear view is not shielding. Use our planned storm room, with water and supplies around it.',true);
  }else if(id==='workshop'){
    action='wrong-room';say(s,'Jack: This open work bay is not our planned protected room. Follow the STORM ROOM sign.',true);
  }else if(id==='shelter'){
    if(!s.shelterChosen){
      s.shelterChosen=true;s.flags.radiationShelterChosen=true;s.checkpoint='shelter-chosen';action='shelter-chosen';discover(s,'rad-shelter');
      say(s,'Emma: Our planned storm room has shielding around it. Bring everyone inside. Jack is already helping.');
    }else say(s,'This is our planned protected room. Its water and supplies are part of the shelter design.');
  }else if(!s.shelterChosen)say(s,'Choose the planned storm room first so the crew knows where to gather.',true);
  else if(s.crew.some(c=>c.id===id)){
    const c=s.crew.find(c=>c.id===id);
    if(!c.called){
      c.called=true;action='crew-called';
      say(s,`${c.name}: Coming with you. We will meet inside the storm room.`);
    }
  }else if(id==='vent'){
    if(!s.ventilationChecked||!s.ventilationOn){
      s.ventilationOn=true;s.ventilationChecked=true;s.flags.radiationVentilationKept=true;action='ventilation-kept';discover(s,'rad-ventilation');
      say(s,'Jack: Fan and cabin air cleaner stay on. The fan mixes cabin air; the cleaner removes breathed-out carbon dioxide.');
    }else say(s,'Jack: Fan and air cleaner stay ON. The fan moves sealed cabin air, not outside Mars air.');
  }else if(id==='headcount'){
    const missing=s.crew.find(c=>!c.called);
    if(missing)say(s,`Emma: We still need ${missing.name}. Go together. Everyone belongs in the storm room.`,true);
    else if(!crewInside(s))say(s,'Emma: Our friends are still walking in. Watch them reach the storm room before the crew check.',true);
    else if(!s.ventilationChecked||!s.ventilationOn)say(s,'Jack: Check that cabin air circulation stays ON before we settle in.',true);
    else if(!inShelter(player))say(s,'Emma: You are part of the crew too. Step inside the storm room for our check.',true);
    else if(!s.headcountConfirmed){
      s.headcountConfirmed=true;s.checkpoint='headcount-confirmed';action='headcount-confirmed';
      say(s,'Emma: Everyone is here and the fan is on. Stay together while the local monitor watches. Time is shortened for play.');
    }else say(s,'Emma: Everyone is accounted for. Let the local particle monitor guide us.');
  }else if(id==='status'){
    if(!prepared(s)||!s.headcountConfirmed)say(s,'Confirm everyone inside and check the cabin fan first.',true);
    else if(!s.alertEnded)say(s,s.waitTime<4?'Local monitor: the simulated alert continues. Stay together. We shorten this wait for our story.':'Local monitor: the simulated alert is easing. Stay inside until its all-clear.');
    else if(!inShelter(player))say(s,'Read the monitor from inside with the crew.',true);
    else if(!s.allClearRead){
      s.allClearRead=true;s.flags.radiationAlertResolved=true;s.checkpoint='all-clear';action='all-clear-read';
      say(s,'The simulated particle alert has ended. Background space radiation remains.');
    }else say(s,'The simulated particle alert has ended. Background space radiation remains.');
  }else if(id==='exit'){
    if(prepared(s)&&s.headcountConfirmed&&s.alertEnded&&s.allClearRead){
      s.complete=true;s.flags.radiationMissionComplete=true;s.checkpoint='complete';action='complete';
      say(s,'Emma: Evidence, a planned shelter, every crewmate and moving cabin air. We looked after each other.');
    }else say(s,!s.headcountConfirmed?'Bring everyone inside, keep air circulation on, then confirm the crew check.':'Read the local monitor all-clear before leaving for the ice supplies.',true);
  }
  refresh(s,player);
  return {handled:true,action};
}
export function updateRadiation(s,dt,input={},player){
  if(s.paused||s.complete||!Number.isFinite(dt)||dt<=0)return s;
  dt=Math.min(dt,RADIATION_BALANCE.maxStep);
  s.time=(s.time+dt)%120;s.messageTime=Math.max(0,s.messageTime-dt);
  if(!s.messageTime)s.messagePriority=false;
  for(const c of s.crew){
    if(!c.called||c.arrived)continue;
    const target=c.route===0?RADIATION_OBJECTS.shelter:c.target;
    const distance=Math.hypot(target.x-c.x,target.y-c.y),step=RADIATION_BALANCE.crewSpeed*dt;
    if(distance<=step){
      c.x=target.x;c.y=target.y;
      if(c.route===0)c.route=1;else c.arrived=true;
    }else{c.x+=(target.x-c.x)/distance*step;c.y+=(target.y-c.y)/distance*step;}
  }
  if(crewInside(s)&&!s.flags.radiationCrewGathered){
    s.flags.radiationCrewGathered=true;s.checkpoint='crew-inside';
    say(s,'Emma: Everyone has reached the storm room. Check the fan, then join us for the crew check.');
  }
  if(!s.ventilationOn&&s.headcountConfirmed){
    s.ventilationChecked=false;s.headcountConfirmed=false;s.waitTime=0;s.alertEnded=false;s.allClearRead=false;
    s.flags.radiationAlertResolved=false;s.alertStatus='elevated';
    say(s,'Jack: Cabin air must keep moving. Restore the fan, then check everyone together again.',true);
  }
  if(prepared(s)&&s.headcountConfirmed&&inShelter(player)&&!s.alertEnded){
    s.waitTime=Math.min(RADIATION_BALANCE.waitSeconds,s.waitTime+dt);
    s.alertStatus=s.waitTime<4?'elevated':'easing';
    if(s.waitTime>=RADIATION_BALANCE.waitSeconds-1e-8){
      s.waitTime=RADIATION_BALANCE.waitSeconds;s.alertEnded=true;s.alertStatus='ended';s.checkpoint='alert-ended';
      say(s,'Noah: The local monitor changed to ALL-CLEAR. Read it with us before leaving the storm room.');
    }
  }
  const pointer=input.pointer,pressed=Boolean(pointer?.pressed)&&finitePoint(pointer);
  if(pressed&&!s.pointerHeld){
    const id=Object.keys(RADIATION_MONITOR_TARGETS).find(key=>{
      const box=RADIATION_MONITOR_TARGETS[key];
      return pointer.x>=box.x&&pointer.x<=box.x+box.w&&pointer.y>=box.y&&pointer.y<=box.y+box.h;
    });
    if(id&&available(s,id)){
      if(withinReach(player,id))interactObject(s,player,id);
      else say(s,'Walk close to the monitor, then click it or press E.',true);
    }
  }
  s.pointerHeld=pressed;
  if(s.allClearRead&&finitePoint(player)&&Math.hypot(player.x-RADIATION_OBJECTS.exit.x,player.y-RADIATION_OBJECTS.exit.y)<=42)interactObject(s,player,'exit');
  return refresh(s,player);
}
