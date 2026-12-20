import {NASA_IMAGES} from './stage5-challenge-media.js';
import {createLeakState,interactLeak,LEAK_OBJECTS,LEAK_DISCOVERIES as BASE_DISCOVERIES} from './stage5.js';
export {LEAK_OBJECTS};
export const LEAK_DISCOVERIES=Object.freeze({...BASE_DISCOVERIES,
  seal:{...BASE_DISCOVERIES.seal,image:NASA_IMAGES.soyuz},
  pressure:{...BASE_DISCOVERIES.pressure,image:NASA_IMAGES.soyuz},
  insulation:{...BASE_DISCOVERIES.insulation,image:NASA_IMAGES.blanket},
  oxygen:{...BASE_DISCOVERIES.oxygen,image:NASA_IMAGES.oxygen,retrievedUtc:'2026-11-15',fact:'Space stations split water with electricity: oxygen goes to the cabin, hydrogen takes a separate path.',details:'NASA’s OGA electrolyzes water in a cell stack. Oxygen enters cabin air; hydrogen is vented or used in carbon dioxide reduction. Your splitter and moving meter are a game puzzle, not real hardware controls.'},
  heat:{...BASE_DISCOVERIES.heat,image:NASA_IMAGES.blanket,retrievedUtc:'2026-11-15',fact:'Sensors and thermostats help electric heaters keep spacecraft equipment from getting too cold.',details:'NASA spacecraft use resistive electric heaters and temperature sensors. MLI helps retain heat. Your BOOST/LOW dial and green target band are invented controls, not a real cabin temperature or NASA procedure.'}
});
export function inspectionSites(){return [{x:120,y:265},{x:470,y:235},{x:730,y:210}];}
export function createDemo(caseId=0){
  const s=createLeakState();
  return Object.assign(s,{phase:'investigate',caseId:Math.abs(Math.trunc(Number.isFinite(caseId)?caseId:0))%3,
    introTime:0,inspected:[false,false,false],diagnosed:false,repairOpen:false,
    patchX:28,patchY:-18,patchAligned:false,tabs:[false,false,false],
    pressureVerified:false,testRunning:false,testProgress:0,testStart:0,pressureTrace:[],pressureSuccessTime:0,
    activeDiscovery:'',discoveryQueue:[],readDiscoveries:[],audioSerial:0,lastSound:'',
    task:'',waterConnected:false,gasRoute:0,cellClock:0,cellNeedle:0,sensorConnected:false,heaterPower:0,mistakes:0,setback:false,taskMessage:'',
    hissStrength:0,crewMood:'alert',breakfastSaved:false,message:'That’s not the radio… find that leak!',messageTime:5});
}
function say(s,text){s.message=text;s.messageTime=4;}
function award(s,id){if(s.discoveries.includes(id))return;s.discoveries.push(id);queueDiscovery(s,id);}
function closest(s,p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
  const objects=[...inspectionSites().map((o,i)=>({...o,id:'inspect'+i})),
    ...Object.entries(LEAK_OBJECTS).filter(([id])=>id!=='leak').map(([id,o])=>({...o,id}))];
  return objects.map(o=>({...o,d:Math.hypot(o.x-p.x,o.y-p.y)})).filter(o=>o.d<=58).sort((a,b)=>a.d-b.d)[0]??null;
}
function cues(s,p){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)){s.hissStrength=0;s.prompt=null;return;}
  const site=inspectionSites()[s.caseId];
  s.hissStrength=s.leakSealed?0:Math.max(0,1-Math.hypot(p.x-site.x,p.y-site.y)/420);
  const o=closest(s,p);s.prompt=null;
  if(!o||s.phase==='complete'||s.task||s.setback)return;
  let label='Inspect',key='E';
  if(o.id.startsWith('inspect')){
    const i=Number(o.id.slice(-1));
    if(i===s.caseId&&s.pressureVerified)return;
    label=i===s.caseId&&s.diagnosed?(!s.leakSealed?(s.patchCarried?'Fit patch':'Find seal kit'):s.pressureVerified?'Seal checked':s.testRunning?'Testing…':'Test seal'):s.inspected[i]?'Check again':'Inspect';
  }else if(o.id==='patchkit')label=s.patchCarried?'Kit packed':s.leakSealed?'Kit used':'Take seal kit';
  else if(o.id==='pressureStation')label=s.pressureRestored?'Air ready':s.pressureVerified?'Fill air':'Test seal first';
  else if(o.id==='oxygen')label=s.oxygenRestored&&s.oxygen>=76?'Oxygen ready':'Make oxygen';
  else if(o.id==='heater'){label=!s.insulationFixed?'Secure MLI wrap':s.heatRestored&&s.temperature>=72?'Warmth ready':'Tune heater';if(!s.insulationFixed&&s.pressureVerified)key='HOLD E';}
  else if(o.id==='exit')label=s.allStable?'Crew safe!':'Check systems';
  s.prompt={key,label,x:o.x,y:o.y-58};
}
export function interactDemo(s,p){
  if(s.paused||s.phase==='complete'||s.repairOpen||s.task||s.setback||s.activeDiscovery)return {handled:false,action:''};
  const o=closest(s,p);if(!o)return {handled:false,action:''};
  if(o.id.startsWith('inspect')){
    const i=Number(o.id.slice(-1));s.inspected[i]=true;
    if(i!==s.caseId){say(s,i===0?'No escaping air here. Keep listening.':'This panel holds pressure. Listen elsewhere.');cues(s,p);return {handled:true,action:'clear-panel'};}
    if(!s.diagnosed){s.diagnosed=true;s.checkpoint='located';say(s,'Found it! Bring the seal kit.');}
    else if(!s.leakSealed){if(s.patchCarried){s.repairOpen=true;say(s,'Center the patch. Secure every edge.');}else say(s,'The Kapton + epoxy kit is waiting.');}
    else if(!s.pressureVerified&&!s.testRunning){s.testRunning=true;s.testProgress=0;s.testStart=s.pressure;s.pressureTrace=[s.pressure];say(s,'Did it hold? Watch the pressure.');}
    else say(s,s.pressureVerified?'Pressure holds. Nice engineering!':'Checking the seal…');
    cues(s,p);return {handled:true,action:s.repairOpen?'repair-open':s.testRunning?'test':'inspect'};
  }
  if(o.id==='patchkit'){const result=interactLeak(s,p);cues(s,p);return result;}
  if(!s.pressureVerified){say(s,s.leakSealed?'Test the seal before refilling.':'Find and seal the leak first.');cues(s,p);return {handled:true,action:'guard'};}
  if(o.id==='oxygen'||o.id==='heater'){
    if(!s.pressureRestored){say(s,'Fill cabin air first.');return {handled:true,action:'guard'};}
    if(o.id==='heater'&&!s.insulationFixed){say(s,'Hold E. Secure the MLI wrap!');return {handled:true,action:'guard'};}
    if(o.id==='oxygen'&&s.oxygenRestored&&s.oxygen>=76){say(s,'Oxygen ready. Save that water!');return {handled:true,action:'ready'};}
    if(o.id==='heater'&&s.heatRestored&&s.temperature>=72){say(s,'Thermostat set. Warmth ready!');return {handled:true,action:'ready'};}
    s.task=o.id==='oxygen'?'oxygen':'heat';s.heaterPower=0;s.allStable=false;
    if(s.task==='oxygen')s.oxygenRestored=false;else s.heatRestored=false;
    s.taskMessage=s.task==='oxygen'?'Connect water. Keep the two gases separate.':'Connect the sensor. Watch heat, save power.';
    cues(s,p);return {handled:true,action:'task-open'};
  }
  const result=interactLeak(s,p);
  if(result.action==='pressure-filled')queueDiscovery(s,'pressure');
  if(s.phase==='complete'){s.breakfastSaved=s.water>=38;s.crewMood='celebrate';say(s,s.breakfastSaved?'Crew safe. Breakfast water saved!':'Crew safe! Try saving breakfast water next.');}
  cues(s,p);return result;
}
export function repairDemo(s,a={}){
  if(s.paused||s.activeDiscovery||!s.repairOpen||s.phase==='complete')return false;
  if(a.cancel){s.repairOpen=false;return false;}
  if(!s.patchAligned){
    if(Number.isFinite(a.moveX))s.patchX=Math.max(-90,Math.min(90,s.patchX+a.moveX));
    if(Number.isFinite(a.moveY))s.patchY=Math.max(-65,Math.min(65,s.patchY+a.moveY));
    if(a.confirm){if(Math.abs(s.patchX)<=7&&Math.abs(s.patchY)<=7){s.patchAligned=true;s.patchX=0;s.patchY=0;say(s,'Good fit! Secure tabs 1, 2, 3.');}else say(s,'Center the patch inside the outline.');}
  }else{
    if(Number.isInteger(a.tab)&&a.tab>=0&&a.tab<3)s.tabs[a.tab]=true;
    if(a.confirm){
      if(s.tabs.every(Boolean)){s.leakSealed=true;s.patchCarried=false;s.repairOpen=false;s.sealProgress=1.8;s.checkpoint='sealed';s.crewMood='hopeful';say(s,'Quiet! Now test your seal.');}
      else say(s,'One more edge needs securing.');
    }
  }
  return s.leakSealed;
}
export function updateDemo(s,dt,input={},p={x:120,y:440}){
  if(s.paused||s.activeDiscovery||s.phase==='complete'||!Number.isFinite(dt)||dt<=0)return s;
  if(s.repairOpen||s.setback){cues(s,p);return s;}
  dt=Math.min(dt,.05);s.introTime+=dt;s.pressureSuccessTime=Math.max(0,s.pressureSuccessTime-dt);
  s.time+=dt;s.messageTime=Math.max(0,s.messageTime-dt);s.discoveryTime=Math.max(0,s.discoveryTime-dt);
  if(s.task){
    if(s.task==='oxygen'){s.cellClock=(s.cellClock+dt)%4;s.cellNeedle=s.cellClock<=2?s.cellClock/2:(4-s.cellClock)/2;}
    else if(s.sensorConnected&&s.heaterPower){
      const rate=s.heaterPower===2?18:7,cost=s.heaterPower===2?2:.9;
      s.temperature+=rate*dt;s.battery=Math.max(0,s.battery-cost*dt);
      if(s.temperature>=92){s.temperature=58;s.heaterPower=0;s.audioSerial++;s.lastSound='heater-trip';mistake(s,'Too hot! Breaker tripped. Try LOW.',0,3);}
    }
    checkSupplies(s);cues(s,p);return s;
  }
  // Passive suit-safe decline; station work requires explicit player actions.
  s.mode='off';
  if(!s.leakSealed){s.pressure=Math.max(12,s.pressure-.6*dt);s.oxygen=Math.max(18,s.oxygen-.35*dt);s.temperature=Math.max(10,s.temperature-.4*dt);}
  else{
    s.oxygen=Math.max(18,s.oxygen-.05*dt);s.temperature=Math.max(10,s.temperature-(s.insulationFixed?.06:.14)*dt);
    if(!s.insulationFixed){s.heaterProgress=input.use&&s.pressureVerified&&closest(s,p)?.id==='heater'?s.heaterProgress+dt:0;
      if(s.heaterProgress>=1.5){s.insulationFixed=true;s.heaterProgress=1.5;award(s,'insulation');say(s,'MLI secured! Keep that heat inside.');}}
  }
  if(s.testRunning){
    if(Math.abs(s.pressure-s.testStart)>.2){s.testRunning=false;s.testProgress=0;say(s,'Pressure changed. Check that seal again.');}
    else{
      s.testProgress+=dt;
      if(s.pressureTrace.length<Math.floor(s.testProgress*2)+1)s.pressureTrace.push(s.pressure);
      if(s.testProgress>=4){s.testRunning=false;s.pressureVerified=true;s.pressureSuccessTime=2.4;s.checkpoint='verified';s.crewMood='relieved';award(s,'seal');say(s,'Seal verified! Nice engineering!');}
    }
  }
  s.allStable=s.leakSealed&&s.pressureVerified&&s.pressureRestored&&s.pressure>=82&&s.oxygen>=76&&s.temperature>=72&&s.insulationFixed&&s.oxygenRestored&&s.heatRestored&&!s.setback;
  s.phase=!s.diagnosed?'investigate':!s.leakSealed?'patch':!s.pressureVerified?'test':'restore';
  s.crewMood=s.allStable?'happy':s.pressureVerified?'relieved':s.leakSealed?'hopeful':'alert';
  cues(s,p);return s;
}

function checkSupplies(s){
  if(!s.pressureRestored)return;
  if(((!s.oxygenRestored||s.oxygen<76)&&(s.water<3||s.battery<4))||((!s.heatRestored||s.temperature<72)&&s.battery<1)){
    s.setback=true;s.allStable=false;s.heaterPower=0;s.task='';s.prompt=null;
    s.taskMessage='Supplies too low. Rethink from your checkpoint.';say(s,s.taskMessage);
  }
}
function mistake(s,text,water=0,battery=0){s.mistakes++;s.water=Math.max(0,s.water-water);s.battery=Math.max(0,s.battery-battery);s.taskMessage=text;}
export function operateDemo(s,a={}){
  if(s.paused||s.activeDiscovery||s.setback||s.phase==='complete'||!s.task)return false;
  if(a.cancel){s.task='';s.heaterPower=0;return true;}
  if(s.task==='oxygen'){
    if(a.water){s.waterConnected=true;s.taskMessage='Route O₂ to cabin; H₂ to recycle.';}
    if(a.route){s.gasRoute=1-s.gasRoute;s.taskMessage=s.gasRoute===1?'Paths set. Split while needle is green.':'Check labels. O₂ belongs in cabin.';}
    if(a.pulse){
      if(!s.waterConnected){s.taskMessage='No water yet. Connect the blue feed.';return false;}
      if(s.water<3||s.battery<4){checkSupplies(s);return false;}
      if(s.gasRoute!==1)mistake(s,'Wrong gas path! O₂ belongs in the cabin.',1,2);
      else if(s.cellNeedle<.3||s.cellNeedle>.7)mistake(s,'Outside green! Batch lost. Try again.',1,2);
      else{
        s.oxygen=Math.min(96,s.oxygen+12);s.audioSerial++;s.lastSound='oxygen-batch';s.water-=3;s.battery-=4;s.taskMessage='Breath boost! Make the next batch in green.';
        if(s.oxygen>=80){s.oxygenRestored=true;s.task='';checkSupplies(s);if(!s.setback&&((s.heatRestored&&s.temperature>=72)||s.battery>=12))s.checkpoint='oxygen-ready';award(s,'oxygen');say(s,'Oxygen ready! Water became breathing air.');}
      }
      s.cellClock=0;s.cellNeedle=0;
    }
  }else{
    if(a.sensor){s.sensorConnected=true;s.taskMessage='Sensor online. BOOST, then LOW near green.';}
    if(Number.isInteger(a.power)&&a.power>=0&&a.power<=2){
      if(!s.sensorConnected)s.taskMessage='Connect the sensor before adding heat.';
      else{s.heaterPower=a.power;s.taskMessage=a.power===2?'BOOST warms fast. Ease off near green.':a.power===1?'LOW saves power. Lock while in green.':'Heater off. Lock while in green.';}
    }
    if(a.lock){
      if(!s.sensorConnected)s.taskMessage='Connect the sensor. We need its reading.';
      else if(s.temperature<72||s.temperature>84)mistake(s,'Not in green yet! Adjust the heater.',0,1);
      else{s.temperature=80;s.heaterPower=0;s.heatRestored=true;s.audioSerial++;s.lastSound='heat-ready';s.task='';checkSupplies(s);if(!s.setback&&s.oxygenRestored&&s.oxygen>=80)s.checkpoint='heat-ready';award(s,'heat');say(s,'Thermostat locked! Cozy, without wasting power.');}
    }
  }
  checkSupplies(s);if(s.setback)s.message=s.taskMessage;return true;
}

function queueDiscovery(s,id){
  if(s.readDiscoveries.includes(id)||s.discoveryQueue.includes(id))return;
  s.discoveryQueue.push(id);s.activeDiscovery=s.discoveryQueue[0];s.discoveryId=s.activeDiscovery;s.discoveryTime=9;
}
export function dismissDiscovery(s){
  if(s.paused||!s.activeDiscovery)return false;
  s.readDiscoveries.push(s.discoveryQueue.shift());s.activeDiscovery=s.discoveryQueue[0]??'';
  s.discoveryId=s.activeDiscovery||null;s.discoveryTime=s.activeDiscovery?9:0;return true;
}
