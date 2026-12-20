import {createDrillState,updateDrill} from './pocket-driller.js';
// Fictional game units throughout. NASA context is documented in science-sources.json.
export const ICE_OBJECTS = Object.freeze({
  drill: Object.freeze({x:240,y:220}),
  purifier: Object.freeze({x:480,y:330}),
  oxygen: Object.freeze({x:730,y:220}),
  reserve: Object.freeze({x:240,y:400}),
  exit: Object.freeze({x:860,y:450})
});
export const ICE_LIMITS = Object.freeze({power:32,ice:12,water:12,oxygen:12,crewReserve:3,oxygenGoal:8});
const EPS = 1e-8;
const clean = n => Math.max(0,n);
const bounded = (n,max,fallback=0) => Number.isFinite(n) ? Math.max(0,Math.min(max,n)) : fallback;

export function createIceState(resources={}) {
  const r=resources ?? {};
  return {phase:'ice',paused:false,time:0,
    resources:{power:bounded(r.power,32,32),ice:bounded(r.ice,12),water:bounded(r.water,12),oxygen:bounded(r.oxygen,12)},
    crewReserve:0,activeTask:null,progress:0,interactionHeld:false,
    drillOpen:false,driller:createDrillState({power:bounded(r.power,32,32)}),drillCredited:0,
    milestones:{drilled:false,purified:false},ready:false,complete:false,checkpoint:'arrival',
    prompt:null,target:'drill',objective:'Find water beneath the red soil.',
    message:'Crew: We need water to drink and oxygen to breathe.',messageTime:6};
}
function say(s,message) { s.message=message;s.messageTime=5; }
function nearest(player) {
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) return null;
  let found=null, distance=64;
  for(const [id,o] of Object.entries(ICE_OBJECTS)) {
    const d=Math.hypot(player.x-o.x,player.y-o.y);
    if(d<=distance) { found=id;distance=d; }
  }
  return found;
}
// Maximum usable seconds of a task. Fractional final steps conserve every input.
function available(s,task) {
  const r=s.resources;
  if(task==='drill') return Math.min(r.power,12-r.ice);
  if(task==='purifier') return Math.min(r.power,r.ice,12-r.water);
  if(task==='oxygen') return Math.min(r.power/2,r.water,(8-r.oxygen)/2);
  if(task==='solar') return (32-r.power)/4;
  return 0;
}
function blocked(s,task) {
  const r=s.resources;
  if(task==='solar') return 'Battery full. Choose a machine.';
  if(task==='oxygen' && r.oxygen>=8-EPS) return 'Oxygen ready. Keep the rest of our water.';
  if(task==='drill' && r.ice>=12-EPS) return 'Ice bin full. Melt and filter it next.';
  if(task==='purifier' && r.water>=12-EPS) return 'Water tank full. Store drinking water or make oxygen.';
  if(r.power<=EPS) return 'Power empty. E at the crew water stand unfolds backup solar.';
  if(task==='purifier' && r.ice<=EPS) return 'Drill some ice first.';
  if(task==='oxygen' && r.water<=EPS) return 'No spare water. Drill, melt and filter more.';
  return 'Choose the next machine.';
}
function refresh(s,player) {
  const r=s.resources;
  s.ready=s.crewReserve>=3-EPS && r.oxygen>=8-EPS;
  if(s.ready) { s.checkpoint=s.complete?'complete':'ready';s.target='exit';s.objective='Water saved. Oxygen ready. Meet the crew.'; }
  else if(r.power<=EPS) { s.target='reserve';s.objective='Unfold backup solar at the crew water stand.'; }
  else if(s.crewReserve<3-EPS && r.water>EPS) { s.target='reserve';s.objective='Set drinking water aside for the crew.'; }
  else if(r.oxygen<8-EPS && r.water>EPS) { s.target='oxygen';s.objective='Use spare water and power to make oxygen.'; }
  else if(r.ice>EPS) { s.target='purifier';s.objective='Melt and filter the ice into clean water.'; }
  else { s.target='drill';s.objective='Drill ice. Water is shared by crew and oxygen.'; }
  if(!s.ready && !s.complete) {
    s.checkpoint=s.crewReserve>=3-EPS?'crew-water':s.milestones.purified?'clean-water':s.milestones.drilled?'ice-found':'arrival';
  }
  s.prompt=null;
  const id=nearest(player);
  if(!id || s.complete) return;
  const labels={drill:'Explore ice pockets',purifier:'Melt + filter',oxygen:r.oxygen>=8-EPS?'Oxygen ready':'Make oxygen',
    reserve:s.crewReserve<3-EPS && r.water>EPS?'Save drinking water':s.activeTask==='solar'?'Stop solar':r.power<32-EPS?'Unfold solar':'Crew water stand',
    exit:s.ready?'Meet the crew':'Check supplies'};
  if(s.activeTask===id) labels[id]='Stop '+(id==='purifier'?'purifier':id);
  s.prompt={key:'E',label:labels[id],x:ICE_OBJECTS[id].x,y:ICE_OBJECTS[id].y-68};
}
export function interactIce(s,player) {
  if(s.paused || s.complete) return {handled:false,action:''};
  if(s.drillOpen)return {handled:false,action:''};
  const id=nearest(player);
  if(!id) return {handled:false,action:''};
  let action='hint';
  if(id==='drill') {
    s.activeTask=null;s.progress=0;s.drillOpen=true;
    s.driller.exitRequested=false;s.driller.accepted=false;s.driller.interactionHeld=true;
    s.driller.pointerHeld=true;s.driller.power=s.resources.power;s.prompt=null;
    return {handled:true,action:'drill-open'};
  }
  if(id==='exit') {
    refresh(s,player);
    if(s.ready) { s.complete=true;s.phase='complete';s.activeTask=null;s.progress=0;s.checkpoint='complete';action='complete';say(s,'Crew: You saved water for us and made air. Come on in.'); }
    else say(s,s.crewReserve<3-EPS?'Save 3 water for drinking at the crew water stand.':'Make 8 oxygen, then meet us here.');
  } else if(id==='reserve' && s.crewReserve<3-EPS && s.resources.water>EPS) {
    const amount=Math.min(3-s.crewReserve,s.resources.water);
    s.resources.water=clean(s.resources.water-amount);s.crewReserve=clean(s.crewReserve+amount);
    action='water-reserved';say(s,s.crewReserve>=3-EPS?'Crew: Drinking water is safe. The oxygen machine cannot use it.':'Crew: A start. We still need more drinking water.');
  } else {
    const task=id==='reserve'?'solar':id;
    if(s.activeTask===task) { s.activeTask=null;s.progress=0;action='task-off';say(s,'Stopped. Supplies stay safe.'); }
    else if(available(s,task)<=EPS) say(s,blocked(s,task));
    else {
      s.activeTask=task;s.progress=0;action=task+'-on';
      say(s,{drill:'Drill running. Ice costs power.',purifier:'Melting and filtering. Clean water costs ice and power.',
        oxygen:'Water + power become oxygen. Save drinking water too.',solar:'Backup solar open. Power is returning. No rush.'}[task]);
    }
  }
  refresh(s,player);
  return {handled:true,action};
}
export function updateIce(s,dt,input={},player) {
  if(s.paused || s.complete || !Number.isFinite(dt) || dt<=0) return s;
  dt=Math.min(dt,.25);s.time=clean(s.time+dt);s.messageTime=clean(s.messageTime-dt);
  if(s.drillOpen)return advanceDrill(s,dt,input,player);
  // Host may instead call interactIce once itself and omit input.interact here.
  if(input.interact && !s.interactionHeld) interactIce(s,player);
  s.interactionHeld=Boolean(input.interact);
  if(s.drillOpen)return advanceDrill(s,dt,{...input,interact:false,pointer:undefined},player);
  const task=s.activeTask;
  if(task) {
    const elapsed=Math.max(0,Math.min(dt,available(s,task))), r=s.resources;
    if(task==='drill') { r.power=clean(r.power-elapsed);r.ice=clean(r.ice+elapsed);s.milestones.drilled ||= r.ice>=1; }
    if(task==='purifier') { r.power=clean(r.power-elapsed);r.ice=clean(r.ice-elapsed);r.water=clean(r.water+elapsed);s.milestones.purified ||= r.water>=1; }
    if(task==='oxygen') { r.power=clean(r.power-2*elapsed);r.water=clean(r.water-elapsed);r.oxygen=clean(r.oxygen+2*elapsed); }
    if(task==='solar') r.power=clean(r.power+4*elapsed);
    s.progress=clean((s.progress+elapsed)%1);
    if(available(s,task)<=EPS) { s.activeTask=null;s.progress=0;say(s,blocked(s,task)); }
  }
  refresh(s,player);return s;
}

function advanceDrill(s,dt,input,player) {
  s.driller.power=s.resources.power;
  updateDrill(s.driller,dt,input);
  s.resources.power=s.driller.power;s.prompt=null;
  s.message=s.driller.message;s.messageTime=5;
  s.interactionHeld=Boolean(input.interact);
  if(s.driller.exitRequested) {
    const fresh=Math.max(0,s.driller.collected-s.drillCredited);
    const stored=Math.min(fresh,12-s.resources.ice);
    s.resources.ice=clean(s.resources.ice+stored);s.drillCredited=clean(s.drillCredited+stored);
    s.milestones.drilled ||= s.drillCredited>=1;
    s.drillOpen=false;
    say(s,stored>0?'Ice secured. Melt and filter it into water.':'Your map is saved. Return when you are ready.');
    refresh(s,player);
  }
  return s;
}
