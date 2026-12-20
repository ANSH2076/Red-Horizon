// All resource values and rates are invented normalized game status, not physics.
export const LEAK_OBJECTS = Object.freeze({
  pressureStation: {x:240,y:200}, patchkit: {x:180,y:380},
  leak: {x:730,y:180}, oxygen: {x:735,y:350},
  heater: {x:470,y:350}, exit: {x:860,y:450}
});
const ECLSS='https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/';
const THERMAL='https://science.nasa.gov/learn/basics-of-space-flight/chapter11-4/';
export const LEAK_DISCOVERIES=Object.freeze({
  seal:{title:'Leak detective!',
    fact:'A 2 mm hole leaked spacecraft air. Crew used Kapton tape temporarily, then epoxy sealant to stabilize pressure.',
    details:'NASA records this repair on Soyuz MS-09 in August 2018. Our kit combines those named materials for a fictional hull repair. Tape is not a proven permanent fix for shattered glass; real sealant curing is not our quick game timer.',
    sourceUrl:'https://www.nasa.gov/wp-content/uploads/2023/04/nasa-fy-2020-congressional-justification.pdf',
    recordId:'NASA FY2020 Congressional Justification / LSO-9 / Soyuz MS-09, 2018-08-30',
    retrievedUtc:'2026-11-14',units:'historical hole diameter: millimeters (mm); other information qualitative'},
  pressure:{title:'Air is a team!',
    fact:'Cabin pressure and oxygen are different checks. NASA life-support systems manage both.',
    details:'Adding oxygen is not the same as fixing a leak or removing carbon dioxide. Our mixed-gas reserve is simplified fictional equipment; the game keeps pressure and oxygen separate.',
    sourceUrl:ECLSS,recordId:'environmental-control-and-life-support-systems-eclss / Overview',retrievedUtc:'2026-11-14',units:'not applicable: qualitative reference'},
  oxygen:{title:'Water → breath!',
    fact:'An Oxygen Generation Assembly uses electricity to split water into oxygen and hydrogen.',
    details:'The process is called electrolysis. NASA describes the oxygen going into cabin air, with hydrogen handled separately. Your game spends water and battery charge; its rates are invented.',
    sourceUrl:ECLSS,recordId:'environmental-control-and-life-support-systems-eclss / Oxygen Generation System',retrievedUtc:'2026-11-14',units:'not applicable: qualitative reference'},
  insulation:{title:'Space blanket hero!',
    fact:'Multi-layer insulation, or MLI, helps spacecraft retain heat and reflect sunlight.',
    details:'NASA describes reflective spacecraft blankets, including those on Cassini. Your equipment wrap borrows that idea; it is a fictional repair, not a flight-qualified heater design.',
    sourceUrl:THERMAL,recordId:'basics-of-space-flight/chapter11-4 / Temperature Control Subsystems / MLI',retrievedUtc:'2026-11-14',units:'not applicable: qualitative reference'},
  heat:{title:'Heat keeper!',
    fact:'Spacecraft use electric resistance heaters to keep equipment within its temperature limits.',
    details:'Insulation helps limit heat loss; electric heaters add heat using power. NASA explains both. Your shared oxygen/heater circuit and status bars are simplified game rules.',
    sourceUrl:THERMAL,recordId:'basics-of-space-flight/chapter11-4 / Temperature Control Subsystems / electric heaters',retrievedUtc:'2026-11-14',units:'not applicable: qualitative reference'}
});
export function createLeakState() {
  return {phase:'leak',paused:false,time:0,pressure:58,oxygen:44,temperature:36,
    water:48,battery:64,leakSealed:false,patchCarried:false,sealProgress:0,
    pressureRestored:false,insulationFixed:false,heaterProgress:0,mode:'off',
    prompt:null,message:'Follow the hiss. Rescue your outpost!',messageTime:4,checkpoint:'arrival',
    allStable:false,oxygenRestored:false,heatRestored:false,
    discoveries:[],discoveryId:null,discoveryTime:0};
}
const clamp = (n, lo=0, hi=100) => Math.max(lo,Math.min(hi,n));
function near(player) {
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) return null;
  return Object.keys(LEAK_OBJECTS).map(id=>({id,d:Math.hypot(player.x-LEAK_OBJECTS[id].x,player.y-LEAK_OBJECTS[id].y)}))
    .filter(o=>o.d<=60).sort((a,b)=>a.d-b.d)[0]?.id ?? null;
}
function say(s,text) { s.message=text; s.messageTime=3; }
function unlock(s,id) {
  if(s.discoveries.includes(id))return;
  s.discoveries.push(id);s.discoveryId=id;s.discoveryTime=9;
  // The manual challenge owns a persistent reading queue; legacy callers keep
  // their original timed discoveries and exports.
  if(Array.isArray(s.discoveryQueue)&&Array.isArray(s.readDiscoveries)){
    if(!s.readDiscoveries.includes(id)&&!s.discoveryQueue.includes(id))s.discoveryQueue.push(id);
    s.activeDiscovery=s.discoveryQueue[0]||'';s.discoveryId=s.activeDiscovery||null;
  }
}
function prompt(s, player) {
  const id=near(player); s.prompt=null;
  if (!id || s.phase==='complete') return;
  const labels={pressureStation:s.pressureRestored?'Air ready':'Fill air',
    patchkit:s.patchCarried?'Kit packed':s.leakSealed?'Kit used':'Take seal kit',
    leak:s.leakSealed?'Sealed':s.patchCarried?'Apply epoxy':'Find seal kit',
    oxygen:s.mode==='oxygen'?'Stop OGA':'Start OGA',
    heater:!s.insulationFixed?'Secure MLI wrap':s.mode==='heat'?'Stop heater':'Warm up',
    exit:s.allStable?'All set!':'Check systems'};
  const hold=(id==='leak'&&!s.leakSealed&&s.patchCarried)||(id==='heater'&&s.leakSealed&&!s.insulationFixed);
  s.prompt={key:hold?'HOLD E':'E',label:labels[id],x:LEAK_OBJECTS[id].x,y:LEAK_OBJECTS[id].y-58};
}
export function interactLeak(s, player) {
  if (s.paused || s.phase==='complete') return {handled:false,action:''};
  const id=near(player);
  if (!id) return {handled:false,action:''};
  let action='hint';
  if (id==='patchkit') {
    if (!s.leakSealed&&!s.patchCarried) { s.patchCarried=true; say(s,'Kapton tape + epoxy. Seal team, go!'); action='patch-picked'; }
  } else if (id==='leak') say(s,s.leakSealed?'Hiss stopped. Nice save!':s.patchCarried?'Hold E. Tape, then epoxy!':'Grab the Kapton + epoxy kit.');
  else if (id==='pressureStation') {
    if (!s.leakSealed) say(s,'Seal the leak first.');
    else if (!s.pressureRestored) {
      s.pressure=92; s.oxygen=Math.max(s.oxygen,48); s.pressureRestored=true;
      s.checkpoint='air-ready'; action='pressure-filled'; say(s,'Air reserve online. Oxygen mission next!');unlock(s,'pressure');
    } else say(s,'Reserve connected. Pressure holds.');
  } else if (id==='oxygen') {
    if (!s.leakSealed) say(s,'Seal the leak first.');
    else if (!s.pressureRestored) say(s,'Fill cabin air first.');
    else if (s.mode==='oxygen') { s.mode='off'; action='power-off'; }
    else if (s.water<1) say(s,'Water empty. R retries safely.');
    else if (s.battery<2) say(s,'Switch off. Let the battery recharge.');
    else { s.mode='oxygen'; action='oxygen-on'; say(s,'OGA online! Water + power become oxygen.'); }
  } else if (id==='heater') {
    if (!s.leakSealed) say(s,'Seal the leak first.');
    else if (!s.insulationFixed) say(s,'Hold E. Secure the MLI wrap!');
    else if (s.mode==='heat') { s.mode='off'; action='power-off'; }
    else if (s.battery<2) say(s,'Switch off. Let the battery recharge.');
    else { s.mode='heat'; action='heat-on'; say(s,'Heat on! Oxygen generator takes a break.'); }
  } else if (id==='exit') {
    if (s.allStable) { s.phase='complete'; s.mode='off'; s.prompt=null; action='complete'; say(s,'A little breathing room.'); }
    else say(s,!s.leakSealed?'Seal, then restore the systems.':!s.pressureRestored?'The air reserve is waiting.':s.oxygen<76?'A little more oxygen.':'A little more warmth.');
  }
  prompt(s,player);
  return {handled:true,action};
}
// Campaign close-ups perform the physical work. The original standalone model
// keeps its own hold controls; both paths share the same success/discovery rules.
export function completeLeakRepair(s,kind){
 if(s.paused||s.phase==='complete')return false;
 if(kind==='seal'&&!s.leakSealed&&s.patchCarried){
  s.leakSealed=true;s.patchCarried=false;s.sealProgress=1.8;s.checkpoint='sealed';
  say(s,'Hiss stopped! Refill the cabin air.');unlock(s,'seal');return true;
 }
 if(kind==='insulation'&&s.leakSealed&&!s.insulationFixed){
  s.insulationFixed=true;s.heaterProgress=1.5;say(s,'MLI wrap secured.');unlock(s,'insulation');return true;
 }
 return false;
}
export function updateLeak(s, dt, input={}, player) {
  if (s.paused || s.phase==='complete' || !Number.isFinite(dt) || dt<=0) return s;
  dt=Math.min(dt,.05); s.time+=dt; s.messageTime=Math.max(0,s.messageTime-dt);s.discoveryTime=Math.max(0,s.discoveryTime-dt);
  const id=near(player);
  if (!s.leakSealed) {
    s.pressure=clamp(s.pressure-.60*dt,12); s.oxygen=clamp(s.oxygen-.35*dt,18);
    s.temperature=clamp(s.temperature-.40*dt,10);
    s.sealProgress=input.use&&id==='leak'&&s.patchCarried?s.sealProgress+dt:0;
    if (s.sealProgress>=1.8) {
      s.leakSealed=true; s.patchCarried=false; s.sealProgress=1.8;
      s.checkpoint='sealed'; say(s,'Hiss stopped! Refill the cabin air.');unlock(s,'seal');
    }
  } else {
    s.oxygen=clamp(s.oxygen-.05*dt,18);
    s.temperature=clamp(s.temperature-(s.insulationFixed?.06:.14)*dt,10);
    if (!s.insulationFixed) {
      s.heaterProgress=input.use&&id==='heater'?s.heaterProgress+dt:0;
      if (s.heaterProgress>=1.5) { s.insulationFixed=true; s.heaterProgress=1.5; say(s,'MLI wrap secured. Wake the heater!');unlock(s,'insulation'); }
    }
  }
  if (s.mode==='oxygen') {
    if (!s.leakSealed||!s.pressureRestored||s.water<1.1*dt||s.battery<.8*dt) {
      s.mode='off'; say(s,s.water<1?'Water empty. R retries safely.':'Power low. Standby recharges.');
    } else {
      s.oxygen=clamp(s.oxygen+3.8*dt); s.water=clamp(s.water-1.1*dt); s.battery=clamp(s.battery-.8*dt);
      if (s.oxygen>=90) {
        s.mode='off'; s.oxygenRestored=true; s.checkpoint='oxygen-ready'; say(s,'Breath boost complete! Power the heater next.');unlock(s,'oxygen');
      }
    }
  } else if (s.mode==='heat') {
    if (!s.insulationFixed||s.battery<dt) { s.mode='off'; say(s,'Power low. Standby recharges.'); }
    else {
      s.temperature=clamp(s.temperature+4*dt); s.battery=clamp(s.battery-dt);
      if (s.temperature>=86) {
        s.mode='off'; s.heatRestored=true;
        // Keep the earlier recoverable snapshot if water/O2 were wasted first.
        // The O2 margin lets a child walk to the hatch after restoring this stop.
        if(s.pressureRestored&&s.pressure>=82&&s.oxygen>=82)s.checkpoint='heat-ready';
        say(s,'Warm again! Your crew is waiting.');unlock(s,'heat');
      }
    }
  } else s.battery=clamp(s.battery+.5*dt);
  // Reward the useful recovery, including a quick finish before auto-cutoff.
  if(s.leakSealed&&s.pressureRestored&&s.oxygen>=76)unlock(s,'oxygen');
  if(s.leakSealed&&s.insulationFixed&&s.temperature>=72)unlock(s,'heat');
  s.allStable=s.leakSealed&&s.pressureRestored&&s.pressure>=82&&s.oxygen>=76&&s.temperature>=72&&s.insulationFixed;
  s.phase=!s.leakSealed?'leak':!s.pressureRestored||s.oxygen<76?'air':'heat';
  prompt(s,player); return s;
}
