// Original crew identity and decorative positions on the 960 × 540 surface map.
// These actors never add collision boxes or change the player's route.
export const CREW_ROSTER = Object.freeze([
  {id:'leo', name:'Jack', aliases:['Leo','Jack'], role:'Engineer', suit:'#e6ad83', accent:'#bd704c', skin:'#d7966c', hair:'#713e31', surface:{x:688,y:382}},
  {id:'mira', name:'Emma', aliases:['Mira','Emma'], role:'Commander', suit:'#d6c9ad', accent:'#b2a069', skin:'#b87651', hair:'#332c36', surface:{x:884,y:323}},
  {id:'nia', name:'Chloe', aliases:['Nia','Chloe'], role:'Botanist', suit:'#a8c4a2', accent:'#5e9278', skin:'#915b46', hair:'#302b37', surface:{x:865,y:430}},
  {id:'ari', name:'Noah', aliases:['Ari','Noah'], role:'Scientist', suit:'#a9c9d0', accent:'#658caa', skin:'#e0af83', hair:'#4f3d42', surface:{x:640,y:281}}
]);

export function resolveCrew(identity) {
  const first=String(identity||'').trim().toLowerCase().split(/[\s·:]/)[0];
  return CREW_ROSTER.find(p=>p.id===first||p.aliases.some(name=>name.toLowerCase()===first))||null;
}

export function crewSpeaker(identity) {
  const crew=resolveCrew(identity);
  return crew?`${crew.name} · ${crew.role}`:String(identity||'Crew channel');
}

export function crewExpression(state={},story=state.story) {
  if(['worried','determined','relieved','happy'].includes(story?.expression))return story.expression;
  if(state.phase==='complete'||state.mission?.flags?.returnedToEarth)return 'happy';
  if(state.phase==='descent') {
    const cue=state.opening?.cue?.id;
    if(['booster-restored','through-dust','pads-ready','touchdown'].includes(cue))return 'relieved';
    if(cue==='beacons-boosted')return 'determined';
    return state.ship?.fault||['booster','dust'].includes(state.opening?.beat)?'worried':'determined';
  }
  if(['surface','handover'].includes(state.phase))return 'relieved';
  if(state.phase==='radiation') {
    if(state.chapter?.complete||state.chapter?.alertEnded||state.chapter?.allClearRead||state.mission?.flags?.radiationMissionComplete)return 'relieved';
    return state.chapter?.shelterChosen?'determined':'worried';
  }
  if(state.phase==='leak')return state.leak?.allStable?'relieved':state.leak?.leakSealed?'determined':'worried';
  if(state.phase==='circuit')return state.chapter?.fixed?'relieved':'determined';
  if(state.phase==='garden')return state.chapter?.fed?'happy':'determined';
  if(state.phase==='comms'&&state.chapter?.replyReady)return 'happy';
  return 'determined';
}

export function drawCrewPatch(c,id,x,y,size=12) {
  const crew=resolveCrew(id);
  if(!crew)return;
  id=crew.id;
  c.save();c.translate(x,y);c.scale(size/12,size/12);
  c.fillStyle=crew.accent;c.beginPath();c.roundRect(-6,-6,12,12,3);c.fill();
  c.strokeStyle='#f8edcf';c.lineWidth=1.5;c.lineCap='round';c.lineJoin='round';c.beginPath();
  if(id==='leo') {c.moveTo(-3,3);c.lineTo(2,-2);c.moveTo(0,-4);c.lineTo(0,-1);c.lineTo(3,-1);}
  if(id==='mira') {c.moveTo(-3,1);c.lineTo(0,-2);c.lineTo(3,1);c.moveTo(-3,4);c.lineTo(0,1);c.lineTo(3,4);}
  if(id==='nia') {c.moveTo(-2,4);c.quadraticCurveTo(-2,-3,3,-4);c.quadraticCurveTo(5,1,-2,2);}
  if(id==='ari') {c.ellipse(0,0,4,2.2,-.6,0,Math.PI*2);c.moveTo(1,-3);c.lineTo(-1,3);}
  c.stroke();c.restore();
}

// UI can draw these same original crew faces into a small canvas avatar.
// Semantic ids and previous display names remain valid for saved checkpoints.
export function drawCrewPortrait(c,identity,x,y,size=96,expression='happy') {
  const crew=resolveCrew(identity);
  if(!crew)return false;
  const rounded=(a,b,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(a,b,w,h,r);c.fill();};
  const oval=(a,b,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(a,b,rx,ry,0,0,Math.PI*2);c.fill();};
  c.save();c.translate(x,y);c.scale(size/96,size/96);
  c.beginPath();c.roundRect(0,0,96,96,22);c.clip();
  rounded(0,0,96,96,22,'#243c4b');
  const light=c.createLinearGradient(0,0,96,96);light.addColorStop(0,crew.accent);light.addColorStop(1,'#243c4b');
  rounded(3,3,90,90,19,light);
  // A small suit silhouette frames the face with the same patch seen in the yard.
  oval(48,100,34,29,'#263d4d');oval(48,99,30,26,crew.suit);
  rounded(31,80,34,7,3,crew.accent);drawCrewPatch(c,crew.id,64,87,11);
  rounded(13,16,70,65,29,'#263d4d');rounded(17,14,62,65,27,crew.suit);
  rounded(20,23,56,49,22,'#3a5b69');
  rounded(26,24,44,45,19,crew.skin);
  // Hair, eyebrows, eyes and mouth preserve identity across four clear emotions.
  if(crew.id==='nia') {
    for(let i=0;i<6;i++)oval(29+i*7,28-Math.sin(i*.6)*4,7,7,crew.hair);
  } else {
    c.fillStyle=crew.hair;c.beginPath();c.moveTo(27,43);c.quadraticCurveTo(22,18,47,21);
    c.quadraticCurveTo(72,18,70,43);c.lineTo(65,34);c.lineTo(crew.id==='ari'?41:53,31);
    c.lineTo(32,36);c.closePath();c.fill();
    if(crew.id==='leo') {oval(40,24,10,5,crew.hair);oval(45,21,5,5,crew.hair);}
  }
  const worried=expression==='worried',determined=expression==='determined',relieved=expression==='relieved';
  c.strokeStyle=crew.hair;c.lineWidth=2;c.lineCap='round';c.beginPath();
  if(worried) {c.moveTo(33,43);c.lineTo(41,39);c.moveTo(55,39);c.lineTo(63,43);}
  else if(determined) {c.moveTo(33,39);c.lineTo(41,43);c.moveTo(55,43);c.lineTo(63,39);}
  else {c.moveTo(34,40);c.quadraticCurveTo(38,38,41,40);c.moveTo(55,40);c.quadraticCurveTo(59,38,62,40);}
  c.stroke();
  if(relieved) {
    c.beginPath();c.moveTo(35,48);c.quadraticCurveTo(38,44,41,48);c.moveTo(55,48);c.quadraticCurveTo(58,44,61,48);c.stroke();
  } else {
    oval(38,47,determined?2.6:2.3,determined?1.7:worried?3:2.6,'#302f39');
    oval(58,47,determined?2.6:2.3,determined?1.7:worried?3:2.6,'#302f39');
    if(!worried&&!determined) {oval(37.3,46,.7,.9,'#fff3d8');oval(57.3,46,.7,.9,'#fff3d8');}
  }
  c.strokeStyle='#754b40';c.lineWidth=1.5;c.beginPath();c.moveTo(48,48);c.lineTo(46,54);c.lineTo(49,54);c.stroke();
  c.strokeStyle='#673e39';c.lineWidth=2;c.beginPath();
  if(worried) {c.moveTo(40,61);c.quadraticCurveTo(48,54,56,61);c.stroke();}
  else if(determined) {c.moveTo(41,60);c.lineTo(55,59);c.stroke();}
  else if(relieved) {c.moveTo(40,58);c.quadraticCurveTo(48,66,56,58);c.stroke();}
  else {
    c.moveTo(39,57);c.quadraticCurveTo(48,61,57,57);c.quadraticCurveTo(48,72,39,57);c.fillStyle='#673e39';c.fill();
    rounded(42,59,12,3,1,'#fff0ce');
  }
  if(crew.id==='leo')for(const a of [33,37,59,63])oval(a,54,1,1,'#ad6c4e');
  if(crew.id==='ari') {
    c.strokeStyle='#577783';c.lineWidth=1.5;c.beginPath();c.roundRect(31,42,14,11,4);c.roundRect(51,42,14,11,4);c.moveTo(45,46);c.lineTo(51,46);c.stroke();
  }
  // A glass reflection and side connectors keep this a pressure helmet.
  rounded(23,30,3,23,1,'#d2e6dc66');rounded(22,26,16,3,1,'#e4eee27a');
  rounded(14,47,6,17,2,crew.accent);rounded(76,47,6,17,2,crew.accent);
  rounded(38,17,21,3,1,'#fff0ce');c.restore();return true;
}
