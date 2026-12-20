// Campaign story adapters. Member models still own all equipment and supplies.
const clone = value => structuredClone(value);

export const CREW_STORIES = Object.freeze({
  leo: {
    speaker: 'Jack · Engineer', title: 'The welcome lamp',
    goal: 'Finish a little welcome lamp before his first visiting crew goes home.',
    text: 'Jack built the welcome lamp from spare casing. When the storm hits, he holds the backup line for the grow tray. He wants the next crew to find a steady light.',
  },
  nia: {
    speaker: 'Chloe · Botanist', title: 'A meal we grew together',
    goal: 'Keep a tray alive so the departing crew can share something they helped grow.',
    text: 'Chloe tied a blue string around the first seed tray. She keeps every growing note, including the disappointing ones. Dinner is her way of thanking the crew.',
  },
  mira: {
    speaker: 'Emma · Commander', title: 'Every name on the list',
    goal: 'Bring a rested crew home with every name counted and every job handed over.',
    text: 'Emma carries the crew’s seat cards. Everyone comes home, she promises. Before departure she checks people, supplies and conditions. Her favorite sound is everyone answering the roll call.',
  },
  ari: {
    speaker: 'Noah · Scientist', title: 'A clue we can trust',
    goal: 'Bring home a carefully recorded sample whose story scientists can trust.',
    text: 'Noah calls a trustworthy clue his treasure. Every sample label leaves space for what we do not know yet, and for the name of the teammate who helped find it.',
  },
});

const begin = label => [{id:'begin',label}];
export const CHAPTER_STORIES = Object.freeze({
  landing: {id:'landing',speaker:CREW_STORIES.leo.speaker,expression:'relieved',
    text:'You made it! I am Jack. I kept that welcome lamp on for you. Bring the battery to our airlock. We saved you a place inside.',
    choices:[{id:'continue',label:'Bring the battery home',detail:'WASD moves. E picks up or uses nearby equipment.'}]},
  handover: {id:'handover',speaker:CREW_STORIES.mira.speaker,expression:'relieved',
    text:'Steady air. All of us together. We were packing for Earth, then the storm hurt Chloe’s greenhouse. Stay for one more shift. We will get everyone home.',
    choices:[{id:'continue',label:'Help with the handover'}]},
  greenhouse: {id:'greenhouse:intro',speaker:CREW_STORIES.nia.speaker,expression:'worried',
    text:'The storm cracked the greenhouse around our blue-string tray. I promised we would share its first harvest. Scan the walls. I will stay with the seedlings.',
    choices:begin('Find the greenhouse gaps')},
  circuit: {id:'circuit:intro',speaker:CREW_STORIES.leo.speaker,expression:'worried',
    text:'I have the backup line. Chloe’s tray stays lit. Check the power trace and inverter with me. We will make our welcome lamp steady again.',
    choices:begin('Find two clues')},
  leak: {id:'leak:intro',speaker:CREW_STORIES.mira.speaker,expression:'worried',
    text:'Everyone comes home. First we stop that hiss. Seal the hull, then share power between oxygen and heat. Jack has the backup line; I have the crew.',
    choices:begin('Seal our home first')},
  solar: {id:'solar:intro',speaker:CREW_STORIES.leo.speaker,expression:'worried',
    text:'Chloe’s seedlings need light. Storm dust coats the panels, and two connectors failed. We stay sheltered until all-clear. Then reconnect our sunlight. I have your tether.',
    choices:begin('Investigate the panels')},
  radiation: {id:'radiation:intro',speaker:CREW_STORIES.mira.speaker,expression:'worried',
    text:'Everyone comes inside. This particle alert is separate from dust. Read the monitor, choose our protected room, and keep its ventilation on. I am counting names, leaving nobody behind.',
    choices:begin('Check the particle alert'),trainingLabel:'TRAINING ALERT',sourceRefs:['rad-particles','rad-shelter','rad-ventilation','rad-dust']},
  ice: {id:'ice:intro',speaker:CREW_STORIES.ari.speaker,
    text:'I want our sample to reach Earth with us. Find buried ice, filter the water, and save a drinking reserve before making oxygen. I will record the route you discover.',
    choices:begin('Prepare the ship supplies')},
  garden: {id:'garden:intro',speaker:CREW_STORIES.nia.speaker,expression:'happy',
    text:'Our blue-string tray survived. I saved a place for you at dinner. Compare our growing notes fairly, tend the tray, then help me feed and check the crew.',
    choices:begin('Help with our crew dinner')},
  comms: {id:'comms:intro',speaker:CREW_STORIES.mira.speaker,
    text:'Earth should hear all our voices. The signal is scrambled. Check the dish, prepare our crew update, then help Noah check the archived science record.',
    choices:begin('Find our signal')},
  explore: {id:'explore:intro',speaker:CREW_STORIES.ari.speaker,
    text:'Our treasure is a clue we can trust. Survey the ground, seal a dust sample and clear the pretend Earth tracer. I left a space for your name on its label.',
    choices:begin('Bring back a careful sample')},
  return: {id:'return:intro',speaker:CREW_STORIES.mira.speaker,
    text:'Everyone comes home. That means you, too. Check our people, weather and supplies before we board. I will not close this list until every seat is ready.',
    choices:begin('Prepare everyone for home')},
});

export const DECISION_CATALOG = Object.freeze({
  'circuit-evidence': {
    chapter:'circuit',speaker:CREW_STORIES.leo.speaker,title:'Follow the fault',
    text:'Sunlight stays steady, but inverter output cuts out and its fault light glows. Which explanation fits both clues?',
    choices:[
      {id:'trace-inverter',label:'Trace the faulty inverter',detail:'Compare its reading with the tested spare.',correct:true},
      {id:'clean-glass',label:'Clean the panel glass first',detail:'Maybe the panels are making too little power.',
        feedback:'The sunlight reading stays steady. The inverter output cuts out and its fault light glows. Which device matches those clues?'},
    ],
    correctFeedback:'That fits both clues. Send Earth the evidence, then fit the tested spare if our supplies allow it.',
    journal:'A steady input and an intermittent output point to the conversion equipment in this fictional fault. Compare readings with a physical inspection before replacing a part.',
    sourceRefs:['NASA The Fact and Fiction of Martian Dust Storms, 2015-09-18'],
  },
  'plant-comparison': {
    chapter:'garden',speaker:CREW_STORIES.nia.speaker,title:'A fair seedling comparison',sourceRecordId:'OSD-37',
    text:'A real NASA plant study compared flight and ground seedlings. How can we compare the groups fairly?',
    choices:[
      {id:'matched-controls',label:'Match plant variety and growing conditions',detail:'Compare flight and ground groups with matching labels.',correct:true},
      {id:'bigger-is-better',label:'Choose the tallest plant',detail:'Maybe one tall seedling proves space is better.',
        feedback:'One tall plant cannot show what space changed. Compare flight and ground groups with the same plant variety and growing conditions.'},
    ],
    correctFeedback:'A matched ground group helps us ask what changed during spaceflight. Now help with our fictional grow tray.',
    journal:'OSD-37 compares spaceflight and ground plant material. Match the plant ecotype and experimental conditions when reading the groups. These study records do not establish our fictional greenhouse harvest or prove that space always improves growth.',
    sourceRefs:['OSD-37'],
  },
  'return-plan': {
    chapter:'return',speaker:CREW_STORIES.mira.speaker,title:'People before departure',
    text:'The ship can start its engine. Does that mean our crew is ready to leave?',
    choices:[
      {id:'crew-checklist',label:'Check people, supplies and weather',detail:'Then secure the sample and board together.',correct:true},
      {id:'engines-first',label:'Start the engine and hurry aboard',detail:'We can finish the checks on the way.',
        feedback:'An engine cannot check our people, supplies or weather. Complete those checks here, then secure the sample and board together.'},
    ],
    correctFeedback:'Agreed. Check the real stations before boarding. A good plan still needs the work to be done.',
    journal:'Our departure checklist is a fictional safety sequence. Agreeing with Emma does not clear the weather, fill supplies or prepare the crew. Each physical station must still finish its job.',
    sourceRefs:['NASA Science / Mars / Facts / Atmosphere','NASA/JPL Mars 2020 Landing Press Kit / Spacecraft / Biological Cleanliness'],
  },
});

export function createNarrativeState() {
  return {version:1,visits:[],decisions:{}};
}

export function recordChapter(state, phase) {
  if (!Object.hasOwn(CHAPTER_STORIES,phase) || state.visits.includes(phase)) return false;
  state.visits.push(phase);
  return true;
}

export function chapterStory(phase, mission = {}) {
  if (!Object.hasOwn(CHAPTER_STORIES,phase)) return null;
  const result=clone(CHAPTER_STORIES[phase]), flags=mission.flags || {};
  if (phase==='garden' && flags.greenhouseDamaged) result.text='The storm left our tray a smaller harvest. You still have a place at dinner. Compare the growing notes, then help me feed and check everyone.';
  if (phase==='ice' && flags.radiationMissionComplete) result.text='The particle alert ended. Background space radiation remains. Noah has the next job: find ice, filter water, save a drinking reserve, then make oxygen for the ship.';
  return result;
}

export function decisionStory(id, state) {
  if (!Object.hasOwn(DECISION_CATALOG,id) || state.decisions[id]?.resolved) return null;
  const decision=DECISION_CATALOG[id], entry=state.decisions[id];
  const last=entry && decision.choices.find(choice=>choice.id===entry.lastChoice);
  return {id:'narrative:'+id,speaker:decision.speaker,expression:'determined',text:last?.feedback || decision.text,
    choices:decision.choices.map(({id,label,detail})=>({id,label,detail}))};
}

export function chooseNarrative(state, id, choiceId) {
  const rejected={ok:false,correct:false,resolved:false,firstResolution:false,feedback:''};
  if (!Object.hasOwn(DECISION_CATALOG,id)) return rejected;
  const decision=DECISION_CATALOG[id], choice=decision.choices.find(item=>item.id===choiceId);
  if (!choice) return rejected;
  if (state.decisions[id]?.resolved) return {ok:true,correct:true,resolved:true,firstResolution:false,feedback:decision.correctFeedback};
  const entry=state.decisions[id] ||= {attempts:0,mistakes:0,resolved:false,lastChoice:null};
  entry.attempts++;
  entry.lastChoice=choiceId;
  entry.resolved=Boolean(choice.correct);
  if (!entry.resolved) entry.mistakes++;
  return {ok:true,correct:entry.resolved,resolved:entry.resolved,firstResolution:entry.resolved,
    feedback:entry.resolved ? decision.correctFeedback : choice.feedback};
}

export function crewJournal(mission = {}, state = mission.narrative || createNarrativeState()) {
  const entries=Object.entries(CREW_STORIES).map(([id,crew])=>({id:'crew:'+id,kind:'crew',speaker:crew.speaker,title:crew.title,text:crew.text}));
  for (const [id,decision] of Object.entries(DECISION_CATALOG)) {
    const entry=state.decisions[id];
    if (entry?.resolved) entries.push({id:'decision:'+id,kind:'decision',speaker:decision.speaker,title:decision.title,
      text:decision.journal,sourceRefs:clone(decision.sourceRefs),corrected:entry.mistakes>0});
  }
  if (mission.flags?.radiationMissionComplete) entries.push({id:'mission:particle-all-clear',kind:'mission',speaker:CREW_STORIES.mira.speaker,
    title:'The all-clear and its limits',text:'The simulated particle alert has ended. Background space radiation remains. Ventilation circulates sealed cabin air while the outer hatch stays shut. Our storm-room sequence is a training story, not a measured astronaut radiation dose.',
    sourceRefs:['rad-particles','rad-shelter','rad-ventilation']});
  return entries;
}

export function endingCallbacks(mission = {}, state = mission.narrative || createNarrativeState()) {
  const flags=mission.flags || {};
  const card=(id,text)=>({id,speaker:CREW_STORIES[id].speaker,title:CREW_STORIES[id].title,text,expression:flags.returnedToEarth?'happy':'determined'});
  if (!flags.returnedToEarth) return [
    card('leo','Jack keeps a space for your name beside the welcome lamp. There is still a crew to help.'),
    card('nia','Chloe checks the blue-string tray. A shared meal is one reason to finish the handover.'),
    card('mira','Emma lays out the seat cards. People, supplies and conditions still need their checks.'),
    card('ari','Noah keeps the sample label ready. A careful record is the next discovery’s starting point.'),
  ];
  let leo=flags.inverterFixed ? 'Jack draws a steady welcome lamp on your patch. You fitted the tested spare. The next crew will see it, too.'
    :flags.inverterBypassed ? 'Jack draws the backup circuit on your mission patch. You kept essential equipment working and left an honest repair note.'
      :'Jack gives you his welcome-lamp sketch. There is always another useful question to ask before the next repair.';
  if (state.decisions['circuit-evidence']?.mistakes && state.decisions['circuit-evidence'].resolved) leo+=' You changed the plan when the evidence asked you to.';
  let nia=flags.sharedEmergencyMeal ? 'Chloe ties a blue string around your mission patch. You shared the crew’s emergency meal. Looking after people counts, even with a small harvest.'
    :flags.freshMeal ? (flags.greenhouseDamaged
      ? 'Chloe ties a blue string around your mission patch. The harvest was smaller, but the meal you shared still mattered.'
      : 'Chloe ties the blue string around your patch. You helped her tray become a harvest and a shared meal. She kept your place at the table.')
      :flags.packedMeal ? 'Chloe keeps a meal label in the growing log. Packed food and saved drinking water helped the crew complete its handover.'
        :'Chloe adds your name to the growing log. Careful notes will help the next crew tend the tray.';
  if (state.decisions['plant-comparison']?.resolved) nia+=' Your matched-group notes travel with the growing log.';
  let mira=flags.radiationMissionComplete && flags.radiationCrewGathered && flags.radiationVentilationKept
    ? 'Everyone came home. Emma turns over the last seat card. From our ventilated storm room to Earth, nobody lost their place.'
    :'Emma turns over every seat card. The crew made it to Earth because preparation was a job you shared.';
  if (state.decisions['return-plan']?.resolved && state.decisions['return-plan'].mistakes) mira+=' You changed the plan before starting the engine.';
  const ari=flags.sampleCollected && flags.sampleSealed
    ? 'Noah sets the sealed sample beside your patch. Our treasure is a question we can trust. Your label carries what you learned and what scientists still need to ask.'
    :flags.sampleCollected && flags.returnSampleContained
      ? 'Noah records the extra containment work beside the sample. You brought its history home honestly, including the repair it needed.'
      :'Noah saves your mission notes. An honest record also says which samples and questions still need more work.';
  return [card('leo',leo),card('nia',nia),card('mira',mira),card('ari',ari)];
}
