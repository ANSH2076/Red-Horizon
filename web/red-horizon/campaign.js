import {createGreenhouse,updateGreenhouse,actGreenhouse,retryGreenhouse} from './greenhouse.js';
import {createSolar,updateSolar,actSolar,retrySolar} from './solar.js';
import {createDemo,updateDemo,interactDemo,LEAK_OBJECTS,LEAK_DISCOVERIES} from './stage5-challenge.js';
import {createIceState,updateIce,interactIce,ICE_OBJECTS} from './members/ice/ice.js';
import {retryDrill} from './members/ice/pocket-driller.js';
import {DONKI_SUMMARY} from './science.js';
import {createExploreState,updateExplore,interactExplore,EXPLORE_OBJECTS} from './members/stage8/campaign/explore.js';
import {createReturnState,updateReturn,interactReturn,RETURN_OBJECTS} from './members/stage8/campaign/final.js';
import {createNarrativeState,recordChapter,chapterStory,decisionStory,chooseNarrative} from './narrative.js';
import {EXTRA_SCIENCE_CARDS} from './science-catalog.js';
import {createRadiationState,updateRadiation,interactRadiation,RADIATION_OBJECTS} from './radiation.js';
import {configureIceTerrain} from './terrain.js';
import {chapterSeed,gradeStage} from './difficulty.js';
import {createHomecoming,updateHomecoming} from './homecoming.js';

export const CAMPAIGN_PHASES=['greenhouse','circuit','leak','solar','radiation','ice','garden','comms','explore','return','takeoff','homecoming'];
export const STAGE_LABELS={
  descent:{number:1,title:'Wrong turn!',difficulty:'calm'},surface:{number:2,title:'Special delivery',difficulty:'calm'},
  interior:{number:3,title:'Welcome home?',difficulty:'steady'},handover:{number:3,title:'A new crew',difficulty:'calm'},
  greenhouse:{number:4,title:'Growing pains',difficulty:'steady'},circuit:{number:'4.1',title:'Lights out?',difficulty:'steady'},
  leak:{number:5,title:'Oxygen!!!',difficulty:'tough'},solar:{number:6,title:'A little sunshine',difficulty:'steady'},
  radiation:{number:'6.1',title:'Inside, together!',difficulty:'tough'},
  ice:{number:7,title:'Ice to meet you',difficulty:'steady'},garden:{number:'7.1',title:'Dinner on Mars',difficulty:'calm'},
  comms:{number:'7.2',title:'Anybody home?',difficulty:'steady'},explore:{number:8,title:'Tiny worlds',difficulty:'steady'},
  return:{number:9,title:'Homeward bound',difficulty:'steady'},takeoff:{number:9,title:'See you, Mars!',difficulty:'calm'},
  homecoming:{number:10,title:'Everyone home',difficulty:'calm'},
  complete:{number:9,title:'Together, we did it',difficulty:'calm'}
};
export const ROOM_OBJECTS={left:{x:240,y:220},middle:{x:470,y:350},right:{x:730,y:220},exit:{x:860,y:450}};
const clamp=n=>Math.max(0,Math.min(100,n));
const copy=value=>structuredClone(value);
export function createMission(){return {resources:{power:70,oxygen:90,water:68,food:64,fuel:65,crewHealth:94,scienceScore:0,battery:90,spareParts:8},flags:{},log:[],discoveries:[],history:[],narrative:createNarrativeState(),stageStats:{},stageAttempts:{},stageResults:{}};}
export function startStageAttempt(s,phase,retry=false){
  const m=s.mission,id={circuit:'circuit-evidence',garden:'plant-comparison',return:'return-plan'}[phase];
  m.stageStats ||= {};m.stageAttempts ||= {};m.stageResults ||= {};
  m.stageAttempts[phase]=(m.stageAttempts[phase]||0)+(retry||!m.stageAttempts[phase]?1:0);
  m.stageStats[phase]={mistakes:0,decisionMistakesAtStart:m.narrative?.decisions?.[id]?.mistakes||0};
}
export function recordStageResult(s,phase){
  const m=s.mission,stars=gradeStage(phase,s);m.stageResults ||= {};
  if(stars<2)return;
  const previous=m.stageResults[phase];
  if(!previous||stars>=previous.stars)m.stageResults[phase]={stars,attempts:m.stageAttempts?.[phase]||1,difficulty:m.settings?.difficulty||'normal'};
}
export function story(game,id,speaker,text,choices=[{id:'continue',label:'Let’s go'}]){
  game.state.story={id,speaker,text,choices}; game.state.prompt=null;
}
function near(s,object){return Math.hypot(s.player.x-object.x,s.player.y-object.y)<68;}
function spend(s,cost){const r=s.mission.resources;if(Object.entries(cost).some(([k,v])=>r[k]<v))return false;for(const[k,v]of Object.entries(cost))r[k]-=v;return true;}
function reward(s,id,text){if(s.mission.discoveries.some(x=>x.id===id))return;s.mission.discoveries.push({id,text});s.discovery={id,text,time:9};s.mission.resources.scienceScore+=2;}
export function awardChapterDiscoveries(s,phase){
  for(const card of EXTRA_SCIENCE_CARDS.filter(card=>card.chapter===phase)){
    if(s.mission.discoveries.some(earned=>earned.id===card.id))continue;
    const earned={...card,fact:card.text,retrieved:card.retrievedUtc};
    s.mission.discoveries.push(earned);s.discovery={...earned,time:9};s.mission.resources.scienceScore+=1;
  }
}
function setMessage(game,text){game.say(text,7);}
function mergeChapter(s){if(s.chapter?.resources)Object.assign(s.mission.resources,s.chapter.resources);if(s.chapter?.flags)Object.assign(s.mission.flags,s.chapter.flags);}
export function enterChapter(game,phase){
  const s=game.state; s.mission ||=createMission();s.mission.narrative ||=createNarrativeState();
  if(s.phase!==phase){recordStageResult(s,s.phase);awardChapterDiscoveries(s,s.phase==='interior'||s.phase==='handover'?'handover':s.phase);}
  s.phase=phase;s.phaseTime=0;s.story=null;s.prompt=null;s.message='';s.messageTime=0;
  s.stationChallenge=null;
  recordChapter(s.mission.narrative,phase);
  startStageAttempt(s,phase);s.routeChallenge=null;
  s.stageLabel=STAGE_LABELS[phase];s.crewVisible=false;s.repairJob=null;s.chapterMenu='';
  Object.assign(s.player,{x:120,y:440,vx:0,vy:0,carrying:null});
  const r=s.mission.resources,f=s.mission.flags;
  if(phase==='greenhouse'){
    s.chapter=createGreenhouse(r,f);
    story(game,'greenhouse:intro','Chloe · Botanist','Those seedlings are our next dinners. The storm cracked their greenhouse. Scan the walls, then we will fix the gaps together.',[{id:'begin',label:'Send the drone',detail:'WASD moves. E scans nearby.'}]);
  }else if(phase==='circuit'){
    s.chapter={clues:[],sent:false,replyReady:false,wait:0,requiredWaitSeconds:8,fixed:false};
    story(game,'circuit:intro','Jack · Engineer','The greenhouse is holding. Now a power circuit keeps tripping. Find two clues, then ask Earth to check our plan.',[{id:'begin',label:'Look for clues'}]);
  }else if(phase==='leak'){
    s.leak=createDemo(chapterSeed(s.mission.seed??7,'leak'));
    // One arrival rescue cache keeps low-stock campaigns feasible: three good
    // batches need9 water/12 battery, with heat and an error margin beyond that.
    // Higher carried stocks stay intact. Retry restores a snapshot, never grants
    // another cache, and station work never recharges by waiting.
    s.leak.entryCache={water:Math.max(0,12-r.water),battery:Math.max(0,28-r.battery)};
    s.leak.water=Math.max(12,r.water);s.leak.battery=Math.max(28,r.battery);
    s.leak.oxygen=Math.min(54,r.oxygen);
    Object.assign(r,{water:s.leak.water,battery:s.leak.battery});
    s.chapter={work:null,checkpoint:s.leak.checkpoint};
    story(game,'leak:intro','Emma · Commander','A hull leak let air and warmth escape. Find it, fit the patch, and test the seal. Then make oxygen and tune the heater.',[{id:'begin',label:'Keep our home safe',detail:'E inspects equipment. Hold E to secure the MLI wrap.'}]);
  }else if(phase==='solar'){
    s.chapter=createSolar(r,f);
    story(game,'solar:intro','Jack · Engineer','The air machines are safe, but the panels are dusty. More cleaning means more power. Your suit supply decides when to turn back.',[{id:'begin',label:'Investigate the panels'}]);
  }else if(phase==='radiation'){
    s.chapter=createRadiationState();s.chapterCheckpoint=s.chapter.checkpoint;
    story(game,'radiation:intro','Emma · Commander','A separate particle alert just reached our base. The dusty sky cannot tell us what particles are doing. Check the monitor and bring everyone to the protected room.',[{id:'begin',label:'Get the crew inside',detail:'This is a simulated local alert. We stay together.'}]);
  }else if(phase==='ice'){
    // These are empty return-ship supply containers, separate from cabin air/water.
    s.chapter=createIceState({power:Math.min(32,r.power),ice:0,water:0,oxygen:0});s.chapter.lastPower=s.chapter.resources.power;
    configureIceTerrain(s.chapter,{seed:chapterSeed(s.mission.seed??7,'ice'),difficulty:s.mission.settings?.difficulty||'normal'});
    story(game,'ice:intro','Noah · Science crew','Our cabin is safe. The return ship still has empty water and oxygen containers. Drill ice, make clean water, and save some for drinking.',[{id:'begin',label:'Fill the ship supplies',detail:'One E press starts or stops a machine. No rush.'}]);
  }else if(phase==='garden'){
    s.chapter={planted:false,fed:false,health:false,complete:false};
    story(game,'garden:intro','Chloe · Botanist',f.greenhouseDamaged?'Some greenhouse gaps remain, so our harvest is smaller. Help with the grow tray, share dinner, then check on the crew.':'You protected the greenhouse. Help with the grow tray, share dinner, then check on the crew.',[{id:'begin',label:'Look after the crew'}]);
  }else if(phase==='comms'){
    s.chapter={camera:false,tuned:false,sent:false,wait:0,requiredWaitSeconds:9,replyReady:false,packet:null};
    story(game,'comms:intro','Earth · Mission Control','Your report arrived scrambled. Check the dish, send the crew report, then check the science archive. Signals take minutes to cross space. We shorten the wait for play.',[{id:'begin',label:'Find our signal'}]);
  }else if(phase==='explore'){
    s.chapter=createExploreState(r,f);s.chapterCheckpoint=s.chapter.checkpoint;
    story(game,'explore:intro','Noah · Science crew','One last discovery before home. Choose a short survey to save battery, or a longer route for more science. Seal the dust sample and keep Earth material out.',[{id:'begin',label:'Ready for science',detail:'E starts a survey. Click tracer to clean, or use E at the vacuum.'}]);
  }else if(phase==='return'){
    s.chapter=createReturnState(r,{...f,powerShortage:Boolean(f.powerShortagePending||f.stage06PoorCleaning||f.inverterBypassed)});s.chapterCheckpoint=s.chapter.checkpoint;
    story(game,'return:intro','Emma · Commander','You kept our home alive. Now help the visiting crew get back to Earth. Check the weather, crew, and ship supplies before launch.',[{id:'begin',label:'Bring everyone home'}]);
  }
  const introduction=chapterStory(phase,s.mission);
  if(introduction)s.story=introduction;
  if(phase==='leak'){
    const cache=s.leak.entryCache,cacheUsed=cache.water>0||cache.battery>0;
    s.story.choices=s.story.choices.map(choice=>({...choice,detail:
      (cacheUsed?'Emergency cabinet tops up essentials once. ':'')+'E inspects. Hold E to secure the MLI wrap.'}));
  }
  s.mission.history.push(phase);game.saveCheckpoint(phase+':arrival');
}
function menu(game){
  const s=game.state,c=s.chapter;
  if(!c.actions?.length||s.story)return;
  const signature=JSON.stringify(c.actions);
  if(signature===s.chapterMenu)return;s.chapterMenu=signature;
  let feedback=c.message|| (s.phase==='greenhouse'?'Follow the scanned clues with Chloe.':'What do the clues tell us?');
  if(s.phase==='solar'&&c.view.phase==='result')feedback=c.view.outcome==='success'?`You cleared ${c.view.cleaned} panels. More light can reach the cells. Let us help Noah prepare the ship supplies.`:'You are safely home. Some dust remains, so the next machines will have less power. Noah is ready to help with the ship supplies.';
  story(game,s.phase+':menu',s.phase==='greenhouse'?'Chloe · Botanist':'Jack · Engineer',feedback,c.actions);
}
function confirmCircuit(game){
  story(game,'circuit:plan','Jack · Engineer','The clues point to the inverter. Earth can confirm the plan, but its reply takes time.',[{id:'confirm',label:'Send the evidence',detail:'Wait for a second opinion.'}]);
}
function planGarden(game){
  const s=game.state,r=s.mission.resources,f=s.mission.flags;
  const growing=r.water>=6&&r.power>=4;
  story(game,'garden:plant','Chloe · Botanist',growing
    ?'Chloe has a tray ready. Help with water and light, then bring the harvest to dinner.'
    :'The grow tray needs water and light. Supplies are low, so Chloe will care for the seedlings while we use stored food.',[
    growing?{id:'plant',label:'Tend the grow tray',detail:f.greenhouseDamaged?'Gaps make this harvest smaller.':'The sealed greenhouse protects our harvest.'}
      :{id:'ration',label:'Check the stored food',detail:'Our seedlings stay in Chloe’s care.'}]);
}
function offerDecision(game,id){
  const prompt=decisionStory(id,game.state.mission.narrative);
  if(!prompt)return false;
  game.state.story=prompt;game.state.prompt=null;return true;
}
export function chooseCampaign(game,id){
  const s=game.state,event=s.story?.id;if(!event)return false;
  const choice=s.story.choices.find(c=>c.id===id&&!c.disabled);if(!choice)return false;
  s.story=null;s.messageTime=0;
  if(event.startsWith('narrative:')){
    const decisionId=event.slice('narrative:'.length);
    const result=chooseNarrative(s.mission.narrative,decisionId,id);
    if(!result.ok)return false;
    if(!result.correct){offerDecision(game,decisionId);return true;}
    setMessage(game,result.feedback);
    if(decisionId==='circuit-evidence')confirmCircuit(game);
    else if(decisionId==='plant-comparison')planGarden(game);
    return true;
  }
  if(event==='arrival')return true;
  if(event==='landing'||event==='cabin'||event==='handover')return true;
  if(event.endsWith(':intro')){
    if(s.phase==='greenhouse')actGreenhouse(s.chapter,'begin');
    else if(s.phase==='solar')menu(game);
    return true;
  }
  if(event==='greenhouse:menu'||event==='solar:menu'){
    if(event==='greenhouse:menu'&&id.startsWith('repair:')){game.beginStation('greenhouse-repair','seal',{title:'Save Chloe’s seedlings',choice:id});return true;}
    (s.phase==='greenhouse'?actGreenhouse:actSolar)(s.chapter,id);mergeChapter(s);s.chapterMenu='';
    return true;
  }
  if(event==='circuit:plan'){
    if(id==='confirm'){s.chapter.sent=true;s.chapter.wait=0;setMessage(game,'Message away. Check the room while Earth reads it.');}
    else if(id==='replace'||id==='bypass')game.beginStation('circuit-'+id,'inverter',{title:'Restore the essential circuit'});
    return true;
  }
  if(event==='garden:plant'){
    if(id==='plant')game.beginStation('garden-plant','grow',{title:'A little green on Mars'});
    else if(id==='ration')game.beginStation('garden-ration','meal',{title:'Prepare the food packs'});
    return true;
  }
  if(event==='garden:meal'){
    game.beginStation('garden-meal','meal',{title:'Nobody eats alone',choice:id});
    return true;
  }
  if(event==='comms:send'){
    s.chapter.packet=id;s.chapter.wait=0;
    s.mission.flags.crewPriority=true;
    story(game,'comms:archive','Noah · Science crew','Crew report ready. Now check our science archive. X-class flares are stronger than M-class. Which real 2024 DONKI record is strongest?',DONKI_SUMMARY.records.map(record=>({id:record.id,label:record.classType,detail:'Archived peak: '+record.peakTime.slice(0,10)})));
    return true;
  }
  if(event==='comms:archive'){
    const selected=DONKI_SUMMARY.records.find(record=>record.id===id);
    if(selected?.id===DONKI_SUMMARY.topRecordId){s.chapter.sent=true;s.chapter.wait=0;s.mission.flags.donkiArchiveRead=true;s.mission.log.push({recordId:selected.id,classType:selected.classType,archive:true});reward(s,'donki','You read a real archived solar report. A flare class is not an astronaut radiation dose.');setMessage(game,'Archive checked. Both reports are on their way to Earth.');}
    else story(game,'comms:archive','Noah · Science crew','A bigger number only wins within the same letter. X is above M. Try comparing the letters first.',DONKI_SUMMARY.records.map(record=>({id:record.id,label:record.classType,detail:'Real archived DONKI record'})));
    return true;
  }
  return true;
}
export function finishCampaignStation(game,task,choice=''){
 const s=game.state,c=s.chapter,r=s.mission.resources,f=s.mission.flags;
 if(task==='greenhouse-repair'&&s.phase==='greenhouse'){
  const first=actGreenhouse(c,choice);
  if(first.ok){
   // One crew repair job, with every original per-gap cost still paid once.
   let next=c.view.clues.find(site=>!site.repaired&&Object.entries(site.cost).every(([key,value])=>c.resources[key]>=value));
   while(next){if(!actGreenhouse(c,'repair:'+next.id).ok)break;next=c.view.clues.find(site=>!site.repaired&&Object.entries(site.cost).every(([key,value])=>c.resources[key]>=value));}
  }
  mergeChapter(s);s.chapterMenu='';
 }else if(s.phase==='circuit'&&!c.fixed&&(task==='circuit-replace'||task==='circuit-bypass')){
  if(task==='circuit-replace'&&spend(s,{spareParts:1,power:3})){c.fixed=true;f.inverterFixed=true;reward(s,'circuit','Clues before repairs: compare a sensor reading with a physical inspection.');}
  else if(task==='circuit-bypass'){c.fixed=true;f.inverterBypassed=true;r.power=Math.max(0,r.power-8);reward(s,'circuit-bypass','A backup route can keep essential equipment alive while a failed part is isolated.');}
 }else if(s.phase==='leak'&&(task==='leak-seal'||task==='leak-wrap')){
  // Retired generic puzzles cannot bypass the manual patch/MLI challenge.
  return;
 }else if(s.phase==='garden'){
  if(task==='garden-plant'&&!c.planted&&spend(s,{water:6,power:4})){c.planted=true;r.food=clamp(r.food+(f.greenhouseDamaged?9:20));f.cropExpanded=true;reward(s,'plants','Space crops need water, light, nutrients and a controlled home.');}
  else if(task==='garden-ration'&&!c.planted){c.planted=true;f.foodRationed=true;}
  else if(task==='garden-meal'&&!c.fed){
   if(choice==='fresh'&&spend(s,{food:10,water:2})){c.fed=true;r.crewHealth=clamp(r.crewHealth+6);f.freshMeal=true;}
   else if(choice==='packed'&&spend(s,{food:5})){c.fed=true;f.packedMeal=true;}
   else if(choice==='share'){c.fed=true;r.crewHealth=Math.max(60,r.crewHealth-3);f.sharedEmergencyMeal=true;}
  }else if(task==='garden-health'&&c.fed&&!c.health){c.health=true;f.healthRecorded=true;reward(s,'health','Health reports let a distant flight team help the crew. Food and hydration matter.');}
 }else if(task==='comms-align'&&s.phase==='comms'&&c.camera&&!c.tuned){
  c.tuned=true;reward(s,'delay','Earth and Mars signals can take about 3 to 22 minutes one way. Distance changes the wait.');
 }else if(task==='explore-seal'&&s.phase==='explore'&&c.phase==='sampling'){
  interactExplore(c,EXPLORE_OBJECTS.sample);
 }else if(task==='return-harness'&&s.phase==='return'&&c.phase==='preflight'){
  c.harnessChecked=true;interactReturn(c,RETURN_OBJECTS.crew);
 }
 setMessage(game,task==='greenhouse-repair'?'Chloe: They have a safe home.':task==='leak-seal'?'Emma: The hiss stopped. We did it.':task==='comms-align'?'Earth: We hear you.':'Ready. Nice work, crew.');
}
function genericInteract(game){
  const s=game.state,c=s.chapter,f=s.mission.flags,r=s.mission.resources;
  const at=id=>near(s,ROOM_OBJECTS[id]);
  if(s.phase==='circuit'){
    if(at('left')||at('middle')){
      const id=at('left')?'reading':'inspection';if(!c.clues.includes(id))c.clues.push(id);
      story(game,'circuit:clue','Jack · Engineer',id==='reading'?'Clue: sunlight is steady here, but the inverter output keeps cutting out.':'Clue: the spare inverter passes its self-check. The fitted one has a fault light.',[{id:'continue',label:c.clues.length<2?'Find the other clue':'Compare the clues'}]);
    }else if(at('right')){
      if(c.clues.length<2)setMessage(game,'Two clues first. Check the monitor and the equipment bench.');
      else if(!c.sent){if(!offerDecision(game,'circuit-evidence'))confirmCircuit(game);}
      else if(!c.replyReady)setMessage(game,'Earth is checking. No rush. The reserve keeps us safe.');
      else if(!c.fixed){
        const replacement=r.spareParts>=1&&r.power>=3;
        story(game,'circuit:plan','Earth · Mission Control',replacement
          ?'Confirmed: isolate the faulty inverter. Jack has checked the spare and will help you fit it.'
          :'Confirmed: isolate the faulty inverter. We lack the repair supplies, so Jack will connect the safe backup. It gives us less power.',[
          replacement?{id:'replace',label:'Fit the tested spare',detail:'Watch the circuit become steady.'}
            :{id:'bypass',label:'Connect the safe backup',detail:'Essential equipment can keep working.'}]);
      }
      else setMessage(game,'Circuit stable. The next room needs air.');
    }else if(at('exit')&&c.fixed)enterChapter(game,'leak');
  }else if(s.phase==='garden'){
    if(at('left')&&!c.planted){
      if(!offerDecision(game,'plant-comparison'))planGarden(game);
    }else if(at('middle')&&!c.fed){
      if(!c.planted)setMessage(game,'Chloe needs help at the grow tray first.');
      else{
        const fresh=r.food>=10&&r.water>=2,packed=r.food>=5;
        story(game,'garden:meal','Emma · Commander',fresh
          ?'Everyone helps with dinner. Chloe brings the harvest. Help Emma prepare the meal.'
          :packed?'We have packed meals ready. Help Emma serve the crew while we save our water.'
            :'Our supplies are low. The crew opens its emergency meals so everyone can eat together.',[
          fresh?{id:'fresh',label:'Make dinner together',detail:'A shared meal helps the crew feel ready for home.'}
            :packed?{id:'packed',label:'Serve the packed meals',detail:'Everyone eats and we keep our drinking water.'}
              :{id:'share',label:'Share the crew’s emergency meal',detail:'Less comfort, but everyone eats.'}]);
      }
    }else if(at('right')){
      if(!c.fed)setMessage(game,'Share dinner before recording how the crew feels.');
      else if(!c.health)game.beginStation('garden-health','signal',{variant:'health',title:'Link the crew sensor'});
    }
    else if(at('exit')&&c.planted&&c.fed&&c.health)enterChapter(game,'comms');
  }else if(s.phase==='comms'){
    if(at('left')){c.camera=true;if(!c.tuned)game.beginStation('comms-align','relay');else game.say('Relay locked. Our signal is clear.',3,true);}
    else if(at('middle')){c.camera=true;if(!c.tuned)game.beginStation('comms-align','relay');else game.say('Relay locked. Our signal is clear.',3,true);}
    else if(at('right')){
      if(!c.tuned)setMessage(game,'Find the dish clue, then align the relay.');
      else if(!c.sent)story(game,'comms:send','Emma · Commander','The signal is clear. First tell Earth the crew and base are safe, then send Noah’s checked science archive.',[
        {id:'crew',label:'Prepare both reports',detail:'Crew status first, then our science findings.'}]);
      else if(c.replyReady)game.say('Earth heard us. The next hatch is ready.',4,true);
      else game.say('Earth is reading. Watch the reply bar.',3,true);
    }else if(at('exit')&&c.replyReady)enterChapter(game,'explore');
  }
}
function refreshGenericPrompt(s){
  const c=s.chapter,labels={
    circuit:{left:'Read power trace',middle:'Inspect inverter',right:c.fixed?'Circuit steady':c.sent&&!c.replyReady?'Earth reply · '+Math.max(0,Math.ceil((c.requiredWaitSeconds||8)-c.wait))+'s':c.replyReady?'Read Earth’s reply':'Compare clues',exit:c.fixed?'Help the next room':'Restore the circuit'},
    garden:{left:c.planted?'Grow tray checked':'Help Chloe with the tray',middle:c.fed?'Dinner is ready':c.planted?'Make dinner together':'Help Chloe first',right:c.health?'Crew checked':c.fed?'Check crew health':'Dinner first',exit:c.planted&&c.fed&&c.health?'Send our report':'Look after the crew'},
    comms:{left:'Dish camera',middle:c.tuned?'Relay aligned':'Aim through camera',right:c.replyReady?'Earth heard us':c.sent?'Earth reply · '+Math.max(0,Math.ceil((c.requiredWaitSeconds||9)-c.wait))+'s':'Send our report',exit:c.replyReady?'Explore before home':'Reply crossing space'},
  }[s.phase];s.prompt=null;if(!labels)return;
  for(const[id,o]of Object.entries(ROOM_OBJECTS))if(near(s,o)){s.prompt={key:'E',label:labels[id],x:o.x,y:o.y-70};break;}
}
function updateLeakChapter(game,dt,input){
  const s=game.state,l=s.leak,c=s.chapter,p=s.player;
  if(l.allStable&&Math.hypot(p.x-LEAK_OBJECTS.exit.x,p.y-LEAK_OBJECTS.exit.y)<=42)input={...input,interact:true};
  if(input.interact)interactDemo(l,p);
  updateDemo(l,dt,{use:!!input.use},p);
  for(const id of l.discoveries||[]){const card=LEAK_DISCOVERIES[id];if(!s.mission.discoveries.some(x=>x.id==='leak-'+id)){
    s.mission.discoveries.push({id:'leak-'+id,...card});s.mission.resources.scienceScore+=2;
  }}
  if(l.discoveryTime>0&&l.discoveryId){const card=LEAK_DISCOVERIES[l.discoveryId];s.discovery={id:'leak-'+l.discoveryId,title:card.title,text:card.fact,time:l.discoveryTime,sourceUrl:card.sourceUrl};}
  Object.assign(s.mission.resources,{oxygen:l.oxygen,water:l.water,battery:l.battery});
  s.player.carrying=l.patchCarried?'patch':null;
  if(l.activeDiscovery||l.repairOpen||l.task||l.setback){p.vx=0;p.vy=0;}
  s.prompt=l.activeDiscovery||l.repairOpen||l.task||l.setback?null:l.prompt;
  s.message=l.message;s.messageTime=l.messageTime;
  s.mission.stageStats.leak.mistakes=Math.max(s.mission.stageStats.leak.mistakes,l.mistakes);
  if(!l.setback&&c.checkpoint!==l.checkpoint){c.checkpoint=l.checkpoint;game.saveCheckpoint('leak:'+l.checkpoint);}
  if(l.phase==='complete'){s.mission.flags.habitatSafe=true;enterChapter(game,'solar');}
}
export function updateCampaign(game,dt,input={}){
  const s=game.state;if(s.story||s.paused)return;
  // Persistent Stage5 reading freezes the host clocks too. Keep adapter sync
  // available so an award made by a DOM station action reaches the journal.
  if(s.phase==='leak'&&s.leak.activeDiscovery){s.player.vx=0;s.player.vy=0;updateLeakChapter(game,dt,{});return;}
  s.stageLabel=STAGE_LABELS[s.phase]||s.stageLabel;s.time+=dt;s.phaseTime+=dt;s.messageTime=Math.max(0,s.messageTime-dt);
  if(s.discovery){s.discovery.time-=dt;if(s.discovery.time<=0)s.discovery=null;}
  if(s.phase==='homecoming'){
    const h=s.homecoming,previous=h.phase,done=h.labDone.length;
    updateHomecoming(h,dt,input);Object.assign(s.player,{x:h.actor.x,y:h.actor.y,vx:0,vy:0});
    s.prompt=h.prompt;s.objective=h.objective;
    if(h.message!==s.homecomingMessage){s.homecomingMessage=h.message;game.say(h.message,4);}
    if(h.crew.every(person=>person.recovered)){s.mission.flags.crewRecovered=true;s.mission.flags.returnedToEarth=true;}
    if(previous!==h.phase||done!==h.labDone.length)game.saveCheckpoint('homecoming:'+h.phase+':'+h.labDone.length);
    return;
  }
  if(s.phase==='takeoff'){
    if(s.phaseTime>=15){s.phase='complete';s.endingTime=4;s.stageLabel=STAGE_LABELS.complete;s.mission.flags.returnedToEarth=true;game.saveCheckpoint('mission complete');}return;
  }
  if(s.phase==='greenhouse'||s.phase==='solar'){
    const update=s.phase==='greenhouse'?updateGreenhouse:updateSolar;update(s.chapter,dt,input);mergeChapter(s);s.prompt=s.chapter.prompt;
    if(s.chapter.complete){
      if(s.phase==='greenhouse'){reward(s,'greenhouse','NASA has studied pressurized plant chambers for Mars. No inhabited Mars greenhouse exists today.');enterChapter(game,'circuit');}
      else{s.mission.flags.solarEfficiency=s.chapter.solarEfficiency;s.mission.resources.power=clamp(s.mission.resources.power+s.chapter.solarEfficiency*.3);reward(s,'solar','Dust blocks sunlight. Cleaning panels helps the glass, not the dust still floating in the sky.');enterChapter(game,'radiation');}
    }else menu(game);return;
  }
  const leakBusy=s.phase==='leak'&&(s.leak.repairOpen||s.leak.task||s.leak.activeDiscovery||s.leak.setback);
  if(leakBusy){s.player.vx=0;s.player.vy=0;}
  if(!leakBusy&&!(s.phase==='ice'&&s.chapter.drillOpen)&&!(s.phase==='explore'&&s.chapter.needsDroneControls)&&!(s.phase==='return'&&s.chapter.phase!=='preflight'))game.updatePlayer(dt,input);
  const finishedNext={circuit:s.chapter.fixed?'leak':null,garden:s.chapter.planted&&s.chapter.fed&&s.chapter.health?'comms':null,comms:s.chapter.replyReady?'explore':null}[s.phase];
  if(finishedNext&&Math.hypot(s.player.x-ROOM_OBJECTS.exit.x,s.player.y-ROOM_OBJECTS.exit.y)<=42){enterChapter(game,finishedNext);return;}
  if(s.phase==='explore'||s.phase==='return'){
    const c=s.chapter,exploring=s.phase==='explore';let result;
    if(exploring&&c.phase==='report'&&Math.hypot(s.player.x-EXPLORE_OBJECTS.exit.x,s.player.y-EXPLORE_OBJECTS.exit.y)<=42)input={...input,interact:true};
    if(!exploring&&c.phase==='preflight'&&input.interact&&[RETURN_OBJECTS.weather,RETURN_OBJECTS.crew].some(object=>Math.hypot(s.player.x-object.x,s.player.y-object.y)<=object.radius)){
      if(offerDecision(game,'return-plan'))return;
    }
    if(input.interact&&exploring&&c.phase==='sampling'&&!c.process&&Math.hypot(s.player.x-EXPLORE_OBJECTS.sample.x,s.player.y-EXPLORE_OBJECTS.sample.y)<=65){
      game.beginStation('explore-seal','seal',{title:'Keep Earth out of our sample'});return;
    }
    if(input.interact&&!exploring&&c.phase==='preflight'&&!c.process&&!c.harnessChecked&&Math.hypot(s.player.x-RETURN_OBJECTS.crew.x,s.player.y-RETURN_OBJECTS.crew.y)<=RETURN_OBJECTS.crew.radius){
      game.beginStation('return-harness','filter',{variant:'harness',title:'Every seat. Everyone home.'});return;
    }
    if(input.interact&&!(exploring&&c.needsDroneControls))result=(exploring?interactExplore:interactReturn)(c,s.player);
    if(result?.action==='facts')story(game,s.phase+':facts','NASA field guide',exploring?'Scientists protect samples from Earth contamination so they can trust a discovery. Our purple dots are pretend training tracer, not alien life.':'A real Mars journey takes months. Our short journey shows the story passing, not a real flight timetable.',[{id:'continue',label:'Back to our mission'}]);
    (exploring?updateExplore:updateReturn)(c,dt,{...input,shoot:Boolean(input.pointer?.pressed),aim:input.pointer},s.player);
    mergeChapter(s);s.prompt=c.prompt;s.message=c.message;s.messageTime=c.messageTime;
    if(c.checkpoint!==s.chapterCheckpoint){s.chapterCheckpoint=c.checkpoint;game.saveCheckpoint(c.checkpoint);}
    if(exploring&&c.flags.sampleSealed)reward(s,'sample','A sealed sample keeps Earth material out, helping scientists trust what they find.');
    if(c.complete){
      if(exploring)enterChapter(game,'return');
      else{
        recordStageResult(s,'return');awardChapterDiscoveries(s,'return');
        s.phase='homecoming';s.phaseTime=0;s.stageLabel=STAGE_LABELS.homecoming;s.prompt=null;s.story=null;s.message='';s.messageTime=0;
        s.mission.flags.earthOrbitReached=true;s.mission.flags.returnedToEarth=false;s.mission.flags.homecomingStarted=true;
        s.homecoming=createHomecoming(s.mission);s.homecomingMessage='';s.mission.history.push('homecoming');game.saveCheckpoint('homecoming:arrival');
      }
    }
    return;
  }
  if(s.phase==='leak'){updateLeakChapter(game,dt,input);return;}
  if(s.phase==='radiation'){
    const c=s.chapter;
    if(c.allClearRead&&Math.hypot(s.player.x-RADIATION_OBJECTS.exit.x,s.player.y-RADIATION_OBJECTS.exit.y)<=42)input={...input,interact:true};
    if(input.interact){const result=interactRadiation(c,s.player);if(result.action==='wrong-room')s.mission.stageStats.radiation.mistakes++;}
    updateRadiation(c,dt,input,s.player);
    s.prompt=c.prompt;s.objective=c.objective;s.message=c.message;s.messageTime=c.messageTime;s.messagePriority=Boolean(c.messagePriority);
    Object.assign(s.mission.flags,c.flags);
    if(c.checkpoint!==s.chapterCheckpoint){s.chapterCheckpoint=c.checkpoint;game.saveCheckpoint('radiation:'+c.checkpoint);}
    if(c.complete)enterChapter(game,'ice');
    return;
  }
  if(s.phase==='ice'){
    const c=s.chapter;
    if(c.ready&&!c.drillOpen&&Math.hypot(s.player.x-ICE_OBJECTS.exit.x,s.player.y-ICE_OBJECTS.exit.y)<=42)input={...input,interact:true};
    if(c.drillOpen)updateIce(c,dt,input,s.player);
    else{if(input.interact)interactIce(c,s.player);updateIce(c,dt,{},s.player);}
    s.mission.resources.power=clamp(s.mission.resources.power+c.resources.power-c.lastPower);c.lastPower=c.resources.power;
    s.prompt=c.drillOpen?null:c.prompt;s.message=c.message;s.messageTime=c.messageTime;
    if(c.milestones.drilled)reward(s,'ice','NASA maps buried Mars ice as a possible resource for future explorers.');
    if(c.complete){s.mission.flags.shipSupplied=true;s.mission.flags.crewWaterReserved=true;s.mission.flags.shipOxygenReady=true;s.mission.resources.water=clamp(s.mission.resources.water+c.resources.water);enterChapter(game,'garden');}return;
  }
  const c=s.chapter;
  if(s.phase==='circuit'&&c.sent&&!c.replyReady){c.wait+=dt;if(c.wait>=(c.requiredWaitSeconds||8)){c.replyReady=true;game.say('Earth reply received. The repair is confirmed.',4,true);}}
  if(s.phase==='comms'&&c.sent&&!c.replyReady){c.wait+=dt;if(c.wait>=(c.requiredWaitSeconds||9)){c.replyReady=true;s.mission.flags.reportReceived=true;game.say('Earth: We hear you. Safe travels, crew.',4,true);}}
  if(input.interact)genericInteract(game);refreshGenericPrompt(s);
}
export function retryCampaign(game){
  const s=game.state;
  if(s.phase==='ice'){
    if(s.chapter.drillOpen)retryDrill(s.chapter.driller);
    else setMessage(game,'Your survey notes and supplies stay safe. Open the drill to make a new plan.');
    return true;
  }
  if(s.phase==='greenhouse'){s.story=null;retryGreenhouse(s.chapter);s.chapterMenu='';menu(game);return true;}
  if(s.phase==='solar'){s.story=null;retrySolar(s.chapter);s.chapterMenu='';return true;}
  return false;
}
