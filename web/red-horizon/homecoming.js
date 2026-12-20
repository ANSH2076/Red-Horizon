import {buildLabFindings} from './homecoming-findings.js';

// Fictional screen-space choreography, not an entry trajectory or lab measurement.
export const HOMECOMING_GATES=Object.freeze([
  {x:380,y:180,rx:150,ry:46},{x:610,y:300,rx:150,ry:46},
]);
export const HOMECOMING_OBJECTS=Object.freeze({
  capsule:{x:300,y:325},rescueHatch:{x:820,y:405},celebrationMarker:{x:800,y:405},
  instruments:[{x:240,y:255},{x:480,y:255},{x:720,y:255}],labExit:{x:870,y:430},
});
export const HOMECOMING_LAB_UI=Object.freeze({
  rail:{left:285,right:675,top:330,bottom:390},
  capture:{x:780,y:425,r:55},leave:{x:130,y:425,r:55},
});
const CREW=[['leo','Jack'],['mira','Emma'],['nia','Chloe'],['ari','Noah']];
const TARGETS=[.68,.31,.57],INITIAL_FOCUS=[.16,.84,.12];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b,r=65)=>distance(a,b)<=r;
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const circle=(p,area)=>point(p)&&near(p,area,area.r);
function moveToward(actor,target,speed,dt){
  const length=distance(actor,target),amount=Math.min(length,speed*dt);
  if(length>0){actor.x+=(target.x-actor.x)/length*amount;actor.y+=(target.y-actor.y)/length*amount;}
}
function transition(h,phase,message){
  h.phase=phase;h.phaseTime=0;h.message=message;h.prompt=null;
  if(phase==='recovery'){
    h.capsule={...HOMECOMING_OBJECTS.capsule};h.actor={...h.capsule};
    h.crew.forEach((person,index)=>Object.assign(person,{x:300,y:325+index*3}));
  }else if(phase==='celebration'){
    h.actor={x:170,y:410};
    h.crew.forEach((person,index)=>Object.assign(person,{x:330+index*100,y:340}));
  }else if(phase==='lab')h.actor={x:130,y:430};
}
function refresh(h){
  h.prompt=null;
  if(h.phase==='reentry'){
    const gate=HOMECOMING_GATES[h.gateIndex];
    h.objective=gate?'Steer through the bright return corridor.':'Parachute approach. The rescue team is ready.';
  }else if(h.phase==='splashdown')h.objective='Capsule recovery. A fictional landing, shown slowly.';
  else if(h.phase==='recovery'){
    h.objective=!h.capsuleHatchOpen?'Open the capsule hatch and step onto the rescue deck.'
      :!h.rescueReady?'Help the rescue team at the marked hatch.':'Meet everyone at the rescue hatch.';
    if(!h.capsuleHatchOpen&&near(h.actor,HOMECOMING_OBJECTS.capsule))h.prompt={key:'E / Enter',label:'Step out of the capsule',...HOMECOMING_OBJECTS.capsule};
    else if(h.capsuleHatchOpen&&near(h.actor,HOMECOMING_OBJECTS.rescueHatch))h.prompt={key:'E / Enter',label:h.rescueReady?'Crew coming aboard':'Help the rescue team',...HOMECOMING_OBJECTS.rescueHatch};
  }else if(h.phase==='celebration')h.objective='Your crew is here. Walk onto the welcome dock.';
  else if(h.phase==='lab-intro')h.objective='Several days later · Sample curation laboratory';
  else if(h.phase==='lab'){
    if(h.activeInstrument){
      const active=h.activeInstrument;
      active.progress=clamp(1-Math.abs(active.focus-active.target)/.25,0,1);
      h.objective='Move the focus into the wide green target, then capture the reading.';
      h.prompt={key:'E / Enter',label:Math.abs(active.focus-active.target)<=.1?'Capture aligned reading':'A / D adjusts focus',x:480,y:475};
    }else{
      h.objective=h.labDone.length===3?'All three analyses recorded. Walk to the lab exit.':'Visit the three instruments and check each reading.';
      const index=HOMECOMING_OBJECTS.instruments.findIndex(station=>near(h.actor,station,105));
      if(index>=0)h.prompt={key:'E / Enter',label:h.labDone.includes(index)?'Analysis recorded':'Use this instrument',...HOMECOMING_OBJECTS.instruments[index]};
    }
  }else if(h.phase==='credits')h.objective='The people who made this mission.';
  else if(h.phase==='complete')h.objective='Welcome home.';
  return h;
}
export function createHomecoming(mission={}){
  return refresh({phase:'reentry',time:0,phaseTime:0,paused:false,completed:false,
    capsule:{x:270,y:65},actor:{x:270,y:65},
    crew:CREW.map(([id,name])=>({id,name,x:270,y:65,recovered:false,exited:false})),
    gateIndex:0,parachute:false,capsuleHatchOpen:false,rescueReady:false,recoveryTime:0,
    labFindings:structuredClone(buildLabFindings(mission)),labDone:[],activeInstrument:null,labResult:null,
    prompt:null,message:'Emma: Earth ahead. Follow the wide corridor. The rescue team is waiting.',
    objective:'',_pressed:false,_pointerPressed:false,
  });
}
function walkActor(h,dt,input){
  const dx=Number(Boolean(input.right))-Number(Boolean(input.left));
  const dy=Number(Boolean(input.down))-Number(Boolean(input.up));
  const scale=Math.max(1,Math.hypot(dx,dy));
  h.actor.x=clamp(h.actor.x+dx/scale*185*dt,70,900);
  h.actor.y=clamp(h.actor.y+dy/scale*185*dt,h.phase==='lab'?300:370,470);
}
function updateRecovery(h,dt,input,pressed,clicked){
  const o=HOMECOMING_OBJECTS;
  if(!h.capsuleHatchOpen){
    if(pressed||(clicked&&near(input.pointer,o.capsule,85))){
      h.capsuleHatchOpen=true;h.actor={x:375,y:405};
      h.message='Jack: One at a time. Emma, Chloe and Noah are right behind us.';
    }
    return;
  }
  walkActor(h,dt,input);
  if(near(h.actor,o.rescueHatch)&&(pressed||(clicked&&near(input.pointer,o.rescueHatch,85)))){
    h.rescueReady=true;h.message='Rescue team: Hatch ready. Stay here while everyone comes aboard.';
  }
  h.recoveryTime+=dt;
  h.crew.forEach((person,index)=>{
    if(person.recovered||h.recoveryTime<index*.45)return;
    const target=person.exited?{x:745+index*22,y:405}:{x:375,y:405};
    moveToward(person,target,90,dt);
    if(near(person,target,2)){
      if(!person.exited)person.exited=true;
      else if(h.rescueReady)person.recovered=true;
    }
  });
  if(h.rescueReady&&h.crew.every(person=>person.recovered)&&near(h.actor,o.rescueHatch))transition(h,'celebration','Welcome home! Walk with your crew to the public celebration.');
}
function updateLab(h,dt,input,pressed,clicked){
  const ui=HOMECOMING_LAB_UI,active=h.activeInstrument,p=input.pointer;
  if(active){
    if(input.cancel||(clicked&&circle(p,ui.leave))){h.activeInstrument=null;h.message='The instrument keeps your completed results. You can return to this reading.';return;}
    const direction=Number(Boolean(input.right||input.up))-Number(Boolean(input.left||input.down));
    active.focus=clamp(active.focus+direction*.55*dt,0,1);
    if(point(p)&&(p.down||clicked)&&p.y>=ui.rail.top&&p.y<=ui.rail.bottom)active.focus=clamp((p.x-ui.rail.left)/(ui.rail.right-ui.rail.left),0,1);
    if(pressed||(clicked&&circle(p,ui.capture))){
      if(Math.abs(active.focus-active.target)<=.1){
        h.labDone.push(active.index);
        const finding=h.labFindings[active.index];
        h.labResult={...structuredClone(finding),text:finding.result};
        h.message=finding.result;h.activeInstrument=null;
      }else h.message='Bring the focus into the wide green target. Then capture a reading. No supplies are lost.';
    }
    return;
  }
  walkActor(h,dt,input);
  const index=HOMECOMING_OBJECTS.instruments.findIndex(station=>near(h.actor,station,105));
  if(index>=0&&(pressed||(clicked&&near(p,HOMECOMING_OBJECTS.instruments[index],100)))){
    if(h.labDone.includes(index)){
      const finding=h.labFindings[index];h.labResult={...structuredClone(finding),text:finding.result};
    }else{
      h.activeInstrument={index,focus:INITIAL_FOCUS[index],target:TARGETS[index],progress:0};h.labResult=null;
      h.message='A / D or the focus rail adjusts the instrument. E / Enter captures an aligned reading.';
    }
  }
  if(h.labDone.length===3&&near(h.actor,HOMECOMING_OBJECTS.labExit,60))transition(h,'credits','Your samples and careful records are ready. Meet the people behind the mission.');
}
export function updateHomecoming(h,dt,input={}){
  if(h.paused||h.completed||!Number.isFinite(dt)||dt<=0||h.phase==='credits'||h.phase==='complete')return h;
  input=input&&typeof input==='object'?input:{};
  const step=Math.min(dt,.05);
  const held=Boolean(input.interact||input.enter||input.confirm||input.use);
  const pressed=held&&!h._pressed;h._pressed=held;
  const pointerHeld=Boolean(input.pointer?.pressed||input.pointer?.down);
  const clicked=pointerHeld&&!h._pointerPressed&&point(input.pointer);h._pointerPressed=pointerHeld;
  h.time+=step;h.phaseTime+=step;
  if(h.phase==='reentry'){
    const dx=Number(Boolean(input.right))-Number(Boolean(input.left));
    const dy=Number(Boolean(input.down))-Number(Boolean(input.up));
    h.capsule.x=clamp(h.capsule.x+dx*170*step,70,890);
    h.capsule.y+=clamp(62+dy*45,17,107)*step;
    const gate=HOMECOMING_GATES[h.gateIndex];
    if(gate&&h.capsule.y>=gate.y){
      if(Math.abs(h.capsule.x-gate.x)<=gate.rx){h.gateIndex++;h.message=h.gateIndex===2?'Emma: Corridor complete. Parachute ready.':'Jack: First corridor clear. Follow the next bright ring.';}
      else{h.capsule.y=gate.y;h.message='Steer toward the bright corridor. The approach waits safely for you.';}
    }
    h.actor={...h.capsule};
    if(h.gateIndex===2&&h.capsule.y>=390){h.parachute=true;transition(h,'splashdown','Parachute open. A fictional splashdown and rescue, shown gently for our story.');}
  }else if(h.phase==='splashdown'){
    h.capsule.x+=(300-h.capsule.x)*Math.min(1,step*1.4);
    h.capsule.y=390+Math.min(1,h.phaseTime/3.2)*65;
    h.actor={...h.capsule};
    if(h.phaseTime>=3.2)transition(h,'recovery','Rescue team: Capsule secure. Open the hatch when you are ready.');
  }else if(h.phase==='recovery')updateRecovery(h,step,input,pressed,clicked);
  else if(h.phase==='celebration'){
    walkActor(h,step,input);
    if(near(h.actor,HOMECOMING_OBJECTS.celebrationMarker,60))transition(h,'lab-intro','Several days later · Sample curation laboratory');
  }else if(h.phase==='lab-intro'){
    if(h.phaseTime>=1.8)transition(h,'lab','Noah: Three instruments, three careful checks. Compare each reading before recording a result.');
  }else if(h.phase==='lab')updateLab(h,step,input,pressed,clicked);
  return refresh(h);
}
export function finishHomecomingCredits(h){
  if(h.phase!=='credits')return false;
  transition(h,'complete','Welcome home. Your next mission starts with a new question.');h.completed=true;
  refresh(h);return true;
}
