import { createCompletionCertificate } from './completion-certificate.js';
import { repairDemo, operateDemo, dismissDiscovery, LEAK_DISCOVERIES } from './stage5-challenge.js';
import { createStageAudio } from './stage5-challenge-audio.js';
import { Game } from './engine.js';
import { Renderer } from './renderer.js';
import { drawCampaign } from './campaign-draw.js';
import {SCIENCE_CARDS,DONKI_SUMMARY} from './science.js';
import { EXTRA_SCIENCE_CARDS, SCIENCE_RECORDS } from './science-catalog.js';
import { drawCrewPortrait, resolveCrew, crewSpeaker, crewExpression } from './crew.js';
import { endingCallbacks, crewJournal } from './narrative.js';
import { MissionAudio } from './audio.js';
import {missionStars,gradeStage} from './difficulty.js';
import {STAGE_LABELS} from './campaign.js';
import { DIFFICULTIES, difficultyRules } from './difficulty.js';
import { createCreditsRoll, updateCreditsRoll, stepCreditsRoll, skipCreditsRoll, CREATOR_CREDITS, ATTRIBUTION_CREDITS } from './credits-roll.js';

const $ = id => document.getElementById(id);
const canvas = $('world');
const preferencesKey = 'red-horizon.preferences.v1';
let savedPreferences = {};
try { savedPreferences = JSON.parse(localStorage.getItem(preferencesKey) || '{}') || {}; } catch { /* Browser storage is optional. */ }
const preferences = { difficulty: difficultyRules(savedPreferences.difficulty).id, hints: savedPreferences.hints !== false };
let game = new Game({difficulty: preferences.difficulty});
const renderer = new Renderer(canvas, { chapterDraw: drawCampaign });
const held = new Set();
let jump = false, interact = false, lastTime = 0, previousPhase = 'title', hintUntil = 0;
let pointer=null, sealPointer=null;
let difficultyOpen=false, difficultyChoice=preferences.difficulty;
let creditsRoll=null, creditsMode='about', creditsMission=null, pageFocused=true;
let dialogPaused = false, creditsPaused = false, storySignature = '', storyReference = null;
let filesReturnFocus = null, endingReference = null, endingCards = [], endingIndex = 0, endingShownIndex = -1;
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let reducedMotion = systemMotion.matches;
let chapterChangedAt = 0;
const blockedUntilRelease = new Set();
const interactionKeys = ['KeyE', 'Enter', 'NumpadEnter'];
const stageAudio = createStageAudio();
let stagePanel = '', patchDrag = null;
const leakState = () => game.state.phase === 'leak' ? game.state.leak : null;
function startAudio() { audio.start(); stageAudio.start(); }

// NASA PHOTO HELPERS START
const PHOTO_MOMENTS = [
  {milestone:'descent',cardId:'lighter-world',text:"Mars pulls with about 38% of Earth's gravity."},
  {milestone:'solar',cardId:'dust-hides-light',text:"Dust on InSight's solar panels blocked sunlight and reduced its power."},
  {milestone:'ice',cardId:'vanishing-ice',text:'Phoenix saw exposed ice disappear over four days on Mars.'},
  {milestone:'explore',cardId:'rock-time-capsules',text:"Perseverance's rover selfie combines 57 pictures."},
  {milestone:'return',cardId:'one-small-home',text:"Apollo 17's crew photographed Earth on 7 December 1972."},
];
let photoGame = null, photoPauseOwner = null, photoReturnFocus = null, photoOwner = null;
const photoSeen = new Set(), photoQueue = [], photoConsumedKeys = new Set();
const photoPreloads = new Map();
let photoLoadId = 0;

function preloadNasaPhotos() {
  for (const moment of PHOTO_MOMENTS) {
    const card = SCIENCE_CARDS.find(card => card.id === moment.cardId);
    if (!card?.image || photoPreloads.has(card.image)) continue;
    const image = new Image();
    image.decoding = 'async'; image.src = card.image;
    photoPreloads.set(card.image, image);
    image.decode().catch(() => {});
  }
}

function observeMissionPhotos() {
  preloadNasaPhotos();
  if (photoGame !== game) {
    if ($('nasa-photo').open) $('nasa-photo').close();
    photoGame = game; photoPauseOwner = null; photoReturnFocus = null; photoOwner = null;
    photoSeen.clear(); photoQueue.length = 0;
  }
  const state = game.state;
  const completed={descent:state.flight?.completed&&state.phase!=='descent',solar:state.mission?.history?.includes('radiation'),ice:state.mission?.flags?.shipSupplied,explore:state.mission?.history?.includes('return'),return:state.phase==='homecoming' && state.homecoming?.phase==='lab-intro'};
  for (const moment of PHOTO_MOMENTS) {
    const finished = moment.milestone === 'return' ? completed.return : completed[moment.milestone] || state.mission?.stageResults?.[moment.milestone]?.stars >= 2;
    if (finished && !photoSeen.has(moment.milestone)) {
      photoSeen.add(moment.milestone); photoQueue.push(moment);
    }
  }
  const leak = leakState();
  if (leak?.activeDiscovery && !$('nasa-photo').open && !$('mission-files').open && !state.paused && !state.story) {
    openNasaPhoto({ discoveryId: leak.activeDiscovery }); return;
  }
  if (!photoQueue.length || $('nasa-photo').open || $('mission-files').open || !$('credits-screen').hidden
      || state.paused || state.story || state.stationChallenge || state.chapter?.view?.repair || state.phase === 'title'
      || state.phase === 'complete' || (state.phase === 'homecoming' && state.homecoming?.phase !== 'lab-intro')) return;
  openNasaPhoto(photoQueue.shift());
}
function openNasaPhoto(moment) {
  if ($('nasa-photo').open) return;
  const card = moment.discoveryId ? LEAK_DISCOVERIES[moment.discoveryId] : SCIENCE_CARDS.find(card => card.id === moment.cardId);
  if (!card?.image) return;
  const metadata = typeof card.image === 'object' ? card.image : null;
  photoOwner = moment.discoveryId ? { kind: 'stage5', state: leakState(), id: moment.discoveryId } : { kind: 'mission' };
  photoReturnFocus = document.activeElement;
  photoPauseOwner = photoOwner.kind === 'mission' && !game.state.paused ? game : null;
  if (photoPauseOwner) game.togglePause();
  clearInput();
  const image = $('nasa-photo-image'), loadId = ++photoLoadId;
  image.classList.remove('photo-ready');
  image.removeAttribute('src');
  image.decoding = 'async'; image.src = metadata?.path || card.image;
  image.alt = metadata?.alt || card.imageAlt || card.title;
  $('nasa-photo-fact').textContent = moment.text || card.fact || card.text;
  $('nasa-photo-title').hidden = !moment.discoveryId; $('nasa-photo-title').textContent = card.title;
  $('nasa-photo-caption').hidden = !metadata; $('nasa-photo-caption').textContent = metadata?.caption || '';
  $('nasa-photo-provenance').hidden = !metadata;
  $('nasa-photo-provenance').textContent = metadata ? [metadata.recordId, metadata.retrievedUtc, metadata.units].filter(Boolean).join(' · ') : '';
  $('nasa-photo-credit').textContent = metadata?.credit || card.credit;
  $('nasa-photo-image-source').hidden = !metadata; $('nasa-photo-image-source').href = metadata?.sourceUrl || card.sourceUrl;
  $('nasa-photo-journal').hidden = !moment.discoveryId;
  $('nasa-photo').dataset.owner = photoOwner.kind;
  $('nasa-photo-source').href = card.sourceUrl;
  $('nasa-photo').showModal();
  $('nasa-photo-continue').focus({preventScroll:true});
  image.decode().then(() => {
    if (loadId === photoLoadId && $('nasa-photo').open) image.classList.add('photo-ready');
  }).catch(() => {});
}
function closeNasaPhoto() {
  if (!$('nasa-photo').open) return;
  photoLoadId++; $('nasa-photo-image').classList.remove('photo-ready');
  $('nasa-photo').close();
  if (photoOwner?.kind === 'stage5' && photoOwner.state === leakState() && photoOwner.id === photoOwner.state.activeDiscovery) dismissDiscovery(photoOwner.state);
  const resume = photoPauseOwner === game;
  const returnFocus = photoReturnFocus;
  photoPauseOwner = null; photoReturnFocus = null; photoOwner = null;
  clearInput();
  if (resume && game.state.paused) game.togglePause();
  updateDom(performance.now());
  if ($('nasa-photo').open) return;
  if (!resume && returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  else focusGame();
}
function consumeNasaPhotoKey(event) {
  event.preventDefault(); event.stopImmediatePropagation(); return true;
}
function handleNasaPhotoKeyDown(event) {
  if ($('mission-files').open) return false;
  if (!$('nasa-photo').open) return photoConsumedKeys.has(event.code) ? consumeNasaPhotoKey(event) : false;
  if (event.code === 'Tab' || (['nasa-photo-source','nasa-photo-image-source','nasa-photo-journal','nasa-photo-sound'].some(id => event.target === $(id)) && ['Enter','NumpadEnter','Space'].includes(event.code))) return false;
  photoConsumedKeys.add(event.code); blockedUntilRelease.add(event.code);
  consumeNasaPhotoKey(event);
  if (event.code === 'KeyR' && photoOwner?.kind === 'stage5' && !event.repeat) { retry(); return true; }
  const buttonSpace = event.code === 'Space' && [ $('nasa-photo-close'), $('nasa-photo-continue') ].includes(event.target);
  if (!event.repeat && (['KeyE','Enter','NumpadEnter','KeyX','Escape'].includes(event.code) || buttonSpace || (photoOwner?.kind === 'stage5' && event.code === 'Space'))) closeNasaPhoto();
  return true;
}
function handleNasaPhotoKeyUp(event) {
  if ($('mission-files').open) return false;
  if (!$('nasa-photo').open && !photoConsumedKeys.has(event.code)) return false;
  if (event.code === 'Tab') return false;
  photoConsumedKeys.delete(event.code); blockedUntilRelease.delete(event.code); held.delete(event.code);
  return consumeNasaPhotoKey(event);
}
// NASA PHOTO HELPERS END

const audio = new MissionAudio();
const certificate = createCompletionCertificate($('completion-certificate'), {
  starsFor: missionStars,
  celebrate: () => { clearInput(); audio.celebrate(); },
  dismiss: () => { clearInput(); if (game.state.phase === 'complete') $('finish-certificate').focus({preventScroll:true}); },
});
$('finish-certificate').addEventListener('click', () => certificate.show(game.state));
$('certificate-sound').addEventListener('click', () => { $('sound').click(); updateDom(performance.now()); });
document.addEventListener('click', event => {
  const button = event.target instanceof Element ? event.target.closest('button') : null;
  if (!event.isTrusted || !button || button.disabled || ['sound','nasa-photo-sound','certificate-sound'].includes(button.id)) return;
  if (button.closest('#title-screen,#difficulty-screen,#pause-screen,#finish-screen,#mission-files,#credits-screen,#completion-certificate')) {
    audio.start(); audio.cue('tap');
  }
});
game.state.reducedMotion = reducedMotion;
systemMotion.addEventListener('change', event => { reducedMotion = event.matches || reducedMotion; updateDom(performance.now()); });

function savePreferences() {
  try { localStorage.setItem(preferencesKey, JSON.stringify(preferences)); } catch { /* Keep playing when storage is unavailable. */ }
}
function selectDifficulty(value) {
  preferences.difficulty = difficultyRules(value).id; savePreferences(); updateSettings();
}
function updateSettings() {
  const selected = difficultyRules(preferences.difficulty);
  for (const id of ['pause']) {
    $(id + '-difficulty').value = selected.id;
    $(id + '-difficulty-summary').textContent = selected.summary;
  }
  $('hints').setAttribute('aria-pressed', String(preferences.hints));
  $('hints-value').textContent = preferences.hints ? 'Auto' : 'Off';
}
for (const id of ['pause-difficulty']) {
  $(id).replaceChildren(...Object.values(DIFFICULTIES).map(profile => {
    const option = document.createElement('option'); option.value = profile.id; option.textContent = profile.label; return option;
  }));
  $(id).addEventListener('change', event => selectDifficulty(event.target.value));
}
$('hints').addEventListener('click', () => { preferences.hints = !preferences.hints; savePreferences(); updateSettings(); updateDom(performance.now()); });
updateSettings();

function clearInput() {
  for (const code of held) blockedUntilRelease.add(code);
  held.clear(); jump = false; interact = false;pointer=null;sealPointer=null;
}
function focusGame() {
  if ($('completion-certificate').open) { $('certificate-close').focus({preventScroll:true}); return; }
  if ($('nasa-photo').open) { $('nasa-photo-continue').focus({preventScroll:true}); return; }
  if (difficultyOpen) { $(`difficulty-${difficultyChoice}`).focus({preventScroll:true}); return; }
  if (!$('credits-screen').hidden) { $('credits-pause').focus({preventScroll:true}); return; }
  if (game.state.paused) { $('resume').focus({ preventScroll: true }); return; }
  if (game.state.phase === 'title') { $('begin').focus({ preventScroll: true }); return; }
  if (game.state.phase === 'complete') { $('finish-credits').focus({ preventScroll: true }); return; }
  if (game.state.story && !game.state.paused) { $('story-choices').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); return; }
  canvas.focus({ preventScroll: true });
}
function start() {
  if (game.state.phase !== 'title' || difficultyOpen) return;
  startAudio(); openDifficulty();
}
function openDifficulty() {
  difficultyOpen=true;difficultyChoice=preferences.difficulty;clearInput();updateDom(performance.now());focusGame();
}
function closeDifficulty() {difficultyOpen=false;clearInput();updateDom(performance.now());focusGame();}
function launchDifficulty(id) {
  if(!difficultyOpen)return;
  selectDifficulty(id);difficultyOpen=false;game=new Game({difficulty:preferences.difficulty});game.start();
  clearInput();updateDom(performance.now());focusGame();hintUntil=performance.now()+14000;
}
function title() {
  $('credits-screen').hidden=true;creditsRoll=null;creditsMission=null;creditsPaused=false;difficultyOpen=false;
  game=new Game({difficulty:preferences.difficulty});clearInput();updateDom(performance.now());focusGame();
}
function pause() {
  if (['title','complete'].includes(game.state.phase)) return;
  if (!game.state.paused && (leakState()?.task || leakState()?.repairOpen)) { stageAction({cancel:true}, Boolean(leakState().repairOpen)); return; }
  game.togglePause(); clearInput();
  updateDom(performance.now());
  if (!game.state.paused) focusGame(); else $('resume').focus({ preventScroll: true });
}
function retry() {
  if (game.state.phase === 'complete') { replay(); return; }
  if (photoOwner?.kind === 'stage5') {
    photoLoadId++; $('nasa-photo').close(); photoOwner=null; photoPauseOwner=null; photoReturnFocus=null;
  }
  game.retry();
  if (game.state.paused) game.togglePause();
  clearInput(); updateDom(performance.now()); focusGame(); hintUntil = performance.now() + 12000;
}
function replay() {title();openDifficulty();}
function renderCreditData() {
  $('credits-team').replaceChildren(...CREATOR_CREDITS.map(entry=>{
    const li=document.createElement('li'),badge=document.createElement('span'),copy=document.createElement('div');
    badge.className='credit-badge';badge.textContent=entry.name[0];
    const name=document.createElement('strong'),role=document.createElement('small');name.textContent=entry.name;role.textContent=entry.role;
    copy.append(name,role);li.append(badge,copy);return li;
  }));
  $('credits-attributions').replaceChildren(...ATTRIBUTION_CREDITS.map(entry=>{
    const article=document.createElement('article'),heading=document.createElement('h3'),text=document.createElement('p');
    heading.textContent=entry.title;text.textContent=entry.text;article.append(heading,text);
    if(entry.href){const link=document.createElement('a');link.href=entry.href;link.textContent=entry.link;link.target='_blank';link.rel='noopener';article.append(link);}
    return article;
  }));
}
function showCredits(ending=false) {
  creditsMode=ending===true?'ending':'about';
  creditsPaused=!game.state.paused&&!['title','complete'].includes(game.state.phase);
  if(creditsPaused)game.togglePause();
  if(creditsMode==='ending')creditsMission=game;
  clearInput();$('credits-screen').hidden=false;$('credits-viewport').scrollTop=0;
  creditsRoll=createCreditsRoll({distance:Math.max(1,$('credits-track').scrollHeight-$('credits-viewport').clientHeight),reducedMotion});
  updateCreditControls();updateDom(performance.now());$('credits-pause').focus({preventScroll:true});
}
function updateCreditControls() {
  if(!creditsRoll)return;
  $('credits-pause').textContent=creditsRoll.paused?'Play roll':'Pause';
  $('credits-pause').setAttribute('aria-pressed',String(creditsRoll.paused));
  $('credits-fast').setAttribute('aria-pressed',String(creditsRoll.fast));
  $('credits-fast').textContent=creditsRoll.fast?'Speed ×4':'Faster';
  $('credits-reading-note').textContent=reducedMotion?'Gentle motion: use Next page, scroll, or play the roll.':'Space pauses · Arrows read · F speeds up · Escape skips';
}
function closeCredits() {
  if($('credits-screen').hidden)return;
  if(creditsRoll)skipCreditsRoll(creditsRoll);
  if(creditsMode==='ending' && creditsMission===game){
    if(typeof game.finishHomecoming==='function')game.finishHomecoming();
    else if(game.state.homecoming)game.state.homecoming.completed=true;
  }
  $('credits-screen').hidden=true;creditsRoll=null;
  if(creditsPaused&&game.state.paused)game.togglePause();
  creditsPaused=false;clearInput();updateDom(performance.now());focusGame();
}
function creditStep(direction=1) {
  if(!creditsRoll)return;creditsRoll.paused=true;stepCreditsRoll(creditsRoll,direction*$('credits-viewport').clientHeight*.65);
  $('credits-viewport').scrollTop=creditsRoll.position;updateCreditControls();if(creditsRoll.completed)closeCredits();
}
function tickCredits(dt) {
  if($('credits-screen').hidden||!creditsRoll||document.hidden||!pageFocused)return;
  creditsRoll.distance=Math.max(1,$('credits-track').scrollHeight-$('credits-viewport').clientHeight);
  updateCreditsRoll(creditsRoll,dt);$('credits-viewport').scrollTop=creditsRoll.position;
  $('credits-track').dataset.position=String(Math.round(creditsRoll.position));
  if(creditsRoll.completed)closeCredits();
}
renderCreditData();
function openFiles() {
  filesReturnFocus = document.activeElement;
  dialogPaused = !game.state.paused && !['title','complete'].includes(game.state.phase);
  if (dialogPaused) game.togglePause();
  clearInput(); renderScience(); renderJournal(); setNotebookSection('discoveries');
  $('mission-files').showModal(); $('files-discoveries').focus({ preventScroll: true });
}
function setNotebookSection(section) {
  const journal = section === 'journal';
  $('files-science').hidden = journal; $('crew-journal').hidden = !journal;
  $('files-discoveries').setAttribute('aria-pressed', String(!journal));
  $('files-journal').setAttribute('aria-pressed', String(journal));
}
function scienceCard(card) {
  const article = document.createElement('article'); article.className = 'science-card';
  const copy = document.createElement('div');
  const title = document.createElement('h3'); title.textContent = card.title;
  const paragraph = document.createElement('p'); paragraph.textContent = card.text || card.fact || '';
  copy.append(title, paragraph);
  const record = SCIENCE_RECORDS.find(item => item.recordId === card.recordId || item.id === card.recordId);
  const detail = [card.details, card.interpretation, card.limitations].filter(Boolean);
  if (detail.length || card.image || card.recordId) {
    const more = document.createElement('details'); more.className = 'card-context';
    const summary = document.createElement('summary'); summary.textContent = 'Look closer'; more.append(summary);
    if (card.image) {
      const metadata = typeof card.image === 'object' ? card.image : null;
      const picture = document.createElement('img'); picture.src = metadata?.path || card.image;
      picture.alt = metadata?.alt || card.imageAlt || card.title; picture.loading = 'lazy'; more.append(picture);
      if (metadata) {
        const caption = document.createElement('p'); caption.textContent = metadata.caption; more.append(caption);
        const credit = document.createElement('small'); credit.textContent = [metadata.credit, metadata.recordId, metadata.retrievedUtc, metadata.units, metadata.interpretation].filter(Boolean).join(' · '); more.append(credit);
        const link = document.createElement('a'); link.href = metadata.sourceUrl; link.textContent = 'NASA photo source ↗'; link.target = '_blank'; link.rel = 'noopener'; more.append(link);
      }
    }
    for (const text of [...new Set(detail)]) { const p = document.createElement('p'); p.textContent = text; more.append(p); }
    const provenance = document.createElement('small');
    provenance.textContent = [card.archived ? 'Archived research' : 'NASA source', card.recordId,
      card.retrievedUtc || card.retrieved || record?.retrievedUtc,
      card.units || card.unit || record?.units].filter(Boolean).join(' · ');
    more.append(provenance); copy.append(more);
  }
  if (card.sourceUrl) {
    const link = document.createElement('a'); link.href = card.sourceUrl; link.textContent = 'Explore NASA ↗';
    link.target = '_blank'; link.rel = 'noopener'; copy.append(link);
  }
  if (card.credit) { const credit = document.createElement('small'); credit.textContent = card.credit; copy.append(credit); }
  article.append(copy); return article;
}
function renderScience() {
  const discoveries = game.state.mission?.discoveries || [];
  const catalog = [...SCIENCE_CARDS, ...EXTRA_SCIENCE_CARDS, ...Object.values(LEAK_DISCOVERIES)];
  const earned = discoveries.map(discovery => {
    const card = catalog.find(item => item.id === discovery.id);
    if (card) return {...card, ...discovery, text: discovery.fact || card.text};
    return discovery.fact && discovery.sourceUrl ? {...discovery, text: discovery.fact, credit: 'NASA discovery earned during your mission'} : null;
  }).filter(Boolean);
  $('discovery-count').textContent = `${discoveries.length} discoveries earned`;
  $('science-gallery').replaceChildren(...earned.map(scienceCard));
  if (!earned.length) {
    const welcome = document.createElement('p'); welcome.className = 'notebook-note';
    welcome.textContent = 'Your discoveries will appear here as you explore. The NASA library below is always open.';
    $('science-gallery').append(welcome);
  }
  const earnedIds = new Set(earned.map(card => card.id));
  $('science-reference').replaceChildren(...catalog.filter(card => !earnedIds.has(card.id)).map(scienceCard));
  $('donki-archive').textContent = `DONKI archive · 8 to 12 May 2024 · ${DONKI_SUMMARY.recordCount} catalog flare records · strongest listed ${DONKI_SUMMARY.topClass}. This is historical research data, not today’s Mars weather or an astronaut radiation dose.`;
}
function portrait(canvas, speaker, expression='happy') {
  const ctx = canvas.getContext('2d'); ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.dataset.expression=expression;
  if (drawCrewPortrait(ctx, speaker, 0, 0, canvas.width, expression) === false) {
    const size = canvas.width; ctx.fillStyle = '#314b58'; ctx.beginPath(); ctx.roundRect(4, 4, size - 8, size - 8, 25); ctx.fill();
    ctx.fillStyle = '#c2dfd3'; ctx.font = `600 ${size * .3}px 'Nunito', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(speaker || 'Radio').slice(0, 1).toUpperCase(), size / 2, size / 2);
  }
}
function renderCaption(message,state) {
  const caption=$('caption'),radio=String(message).match(/^([^:]+):\s*(.*)$/s),crew=resolveCrew(radio?.[1]);
  const expression=crewExpression(state),line=crew?`${crew.name}: ${radio[2]}`:message;
  const signature=JSON.stringify([line,crew?expression:'']);
  if(caption.dataset.line===signature)return;
  caption.dataset.line=signature;caption.replaceChildren();caption.style.display=crew?'flex':'';
  if(crew) {
    caption.style.alignItems='center';caption.style.gap='14px';
    const face=document.createElement('canvas');face.width=120;face.height=120;face.setAttribute('aria-hidden','true');
    face.style.width='54px';face.style.height='54px';face.style.flexShrink='0';
    portrait(face,crew.id,expression);caption.append(face);
  }
  const text=document.createElement('span');text.textContent=line;caption.append(text);
}
function renderJournal() {
  const mission = game.state.mission;
  const entries=crewJournal(mission, mission?.narrative);
  const perfectionGoals={descent:'Follow every beacon without reserve guidance and keep fuel for landing.',greenhouse:'Seal every discovered greenhouse gap.',circuit:'Use both clues and fit the tested inverter.',leak:'Let oxygen and heat finish their full recovery.',solar:'Clean the panels fully and return along the tether.',radiation:'Gather everyone, keep air support on and read the all-clear.',ice:'Keep the drinking reserve and fill the ship oxygen container.',garden:'Tend the tray, share dinner and record crew health.',comms:'Check the archived flare and wait for the reply.',explore:'Try the longer survey, seal the sample and clear the tracer.',return:'Finish weather, supply and crew checks before launch.'};
  entries.push({speaker:'Mission log',title:'Perfection targets',text:'Hard and Extreme reward careful complete work. R retries this section while keeping your learning. '+Object.values(perfectionGoals).join(' ')});
  for(const [phase,result] of Object.entries(mission.stageResults||{})){
    const label=STAGE_LABELS[phase];if(!label)continue;
    entries.push({speaker:'Mission log',title:`Stage ${label.number} · ${label.title}`,text:`${'★'.repeat(result.stars)} · ${difficultyRules(result.difficulty).label} · ${result.attempts} attempt${result.attempts===1?'':'s'}. ${perfectionGoals[phase]||'Finish the crew job carefully.'}`});
  }
  $('journal-entries').replaceChildren(...entries.map(entry => {
    const article = document.createElement('details'); article.className = 'journal-entry';
    const summary = document.createElement('summary');
    const face = document.createElement('canvas'); face.width = 120; face.height = 120; face.setAttribute('aria-hidden', 'true');
    portrait(face, entry.speaker, entry.kind==='crew'?'happy':'determined');
    const heading = document.createElement('span');
    const name = document.createElement('strong'); name.textContent = crewSpeaker(entry.speaker || 'Mission log');
    const title = document.createElement('span'); title.textContent = entry.title;
    heading.append(name, title); summary.append(face, heading); article.append(summary);
    const text = document.createElement('p'); text.textContent = entry.text; article.append(text);
    if (entry.corrected) {
      const lesson = document.createElement('small'); lesson.textContent = 'You checked the evidence and corrected your plan.'; article.append(lesson);
    }
    return article;
  }));
}
function renderEnding(state) {
  if (endingReference !== state.mission) {
    endingReference = state.mission; endingCards = endingCallbacks(state.mission, state.mission.narrative); endingIndex = 0; endingShownIndex = -1;
  }
  if (endingShownIndex === endingIndex) return;
  endingShownIndex = endingIndex;
  const line = endingCards[endingIndex];
  if (!line) { $('ending-voices').hidden = true; return; }
  $('ending-voices').hidden = false;
  $('ending-speaker').textContent = crewSpeaker(line.speaker);
  $('ending-line').textContent = line.text;
  $('ending-next').textContent = `Next crew message → ${endingIndex + 1} / ${endingCards.length}`;
  portrait($('ending-portrait'), line.id || line.speaker, line.expression || crewExpression(state));
}
function closeFiles() {
  $('mission-files').close();
  if (dialogPaused && game.state.paused) game.togglePause();
  dialogPaused = false; updateDom(performance.now());
  if (filesReturnFocus?.isConnected && (game.state.paused || ['title','complete'].includes(game.state.phase))) filesReturnFocus.focus({ preventScroll: true });
  else focusGame();
  filesReturnFocus = null;
}

$('begin').addEventListener('click', start);
$('resume').addEventListener('click', pause);
$('pause').addEventListener('click', pause);
$('retry').addEventListener('click', retry);
$('again').addEventListener('click', replay);
$('credits-replay').addEventListener('click', replay);
$('credits-title-button').addEventListener('click', title);
$('finish-title').addEventListener('click', title);
$('difficulty-title').addEventListener('click', closeDifficulty);
for(const profile of Object.values(DIFFICULTIES)){
  const button=$(`difficulty-${profile.id}`);button.querySelector('strong').textContent=profile.label;button.querySelector('small').textContent=profile.summary;
  button.addEventListener('focus',()=>{difficultyChoice=profile.id;updateDom(performance.now());});
  button.addEventListener('click',()=>launchDifficulty(profile.id));
}
$('credits-pause').addEventListener('click',()=>{if(creditsRoll){creditsRoll.paused=!creditsRoll.paused;updateCreditControls();}});
$('credits-fast').addEventListener('click',()=>{if(creditsRoll){creditsRoll.fast=!creditsRoll.fast;updateCreditControls();}});
$('credits-skip').addEventListener('click',closeCredits);
$('credits-next').addEventListener('click',()=>creditStep(1));
$('credits-previous').addEventListener('click',()=>creditStep(-1));
$('credits-viewport').addEventListener('wheel',()=>{if(creditsRoll){creditsRoll.paused=true;updateCreditControls();}},{passive:true});
$('credits-viewport').addEventListener('scroll',()=>{if(creditsRoll?.paused){creditsRoll.position=Math.min(creditsRoll.distance,$('credits-viewport').scrollTop);}});
for (const id of ['finish-credits','title-credits']) $(id).addEventListener('click', () => showCredits());
$('close-credits').addEventListener('click', closeCredits);
for (const id of ['files', 'title-files', 'finish-files']) $(id).addEventListener('click', openFiles);
$('close-files').addEventListener('click', closeFiles);
$('files-discoveries').addEventListener('click', () => setNotebookSection('discoveries'));
$('files-journal').addEventListener('click', () => setNotebookSection('journal'));
$('ending-next').addEventListener('click', () => { endingIndex = (endingIndex + 1) % Math.max(1, endingCards.length); renderEnding(game.state); });
$('motion').addEventListener('click', () => { reducedMotion = !reducedMotion; game.state.reducedMotion = reducedMotion; updateDom(performance.now()); });
$('discovery-open').addEventListener('click',openFiles);
$('action-cue').addEventListener('click',()=>{
  if (game.state.prompt?.key==='HOLD E') return;
  const state=game.state;
  if(!state.prompt||state.paused||state.story||state.stationChallenge||difficultyOpen||!$('credits-screen').hidden||$('nasa-photo').open||['title','complete'].includes(state.phase))return;
  startAudio();clearInput();interact=true;focusGame();
});
$('mission-files').addEventListener('cancel', event => { event.preventDefault(); closeFiles(); });
$('mission-files').addEventListener('click', event => { if (event.target === $('mission-files')) closeFiles(); });
$('sound').addEventListener('click', () => { startAudio(); audio.setMuted(!audio.muted); $('sound').setAttribute('aria-pressed', String(audio.muted)); $('sound').setAttribute('aria-label', audio.muted ? 'Unmute sound' : 'Mute sound'); focusGame(); });
$('fullscreen').addEventListener('click', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await $('game-shell').requestFullscreen(); } catch { /* Embedded browsers may not allow fullscreen. */ }
  focusGame();
});
function pointerPosition(event){const box=canvas.getBoundingClientRect();return {x:(event.clientX-box.left)/box.width*960,y:(event.clientY-box.top)/box.height*540};}
canvas.addEventListener('pointerdown',event=>{
  if(leakState()?.task||leakState()?.repairOpen||leakState()?.activeDiscovery||leakState()?.setback||game.state.paused||game.state.story||difficultyOpen||!$('credits-screen').hidden||['title','complete'].includes(game.state.phase))return;
  pointer={...pointerPosition(event),pressed:true};
  if(game.state.stationChallenge?.kind==='seal'){pointer.held=true;sealPointer={...pointer,pressed:false};canvas.setPointerCapture?.(event.pointerId);}
  event.preventDefault();focusGame();
});
canvas.addEventListener('pointermove',event=>{
  if(game.state.paused||game.state.story||game.state.stationChallenge?.kind!=='seal'||!(event.buttons&1))return;
  pointer={...pointerPosition(event),pressed:false,held:true};sealPointer=pointer;event.preventDefault();
});
for(const eventName of ['pointerup','pointercancel'])canvas.addEventListener(eventName,event=>{
  if(sealPointer&&game.state.stationChallenge?.kind==='seal')pointer={...pointerPosition(event),pressed:false,held:false};
  sealPointer=null;if(canvas.hasPointerCapture?.(event.pointerId))canvas.releasePointerCapture(event.pointerId);
});

for (const id of ['nasa-photo-close','nasa-photo-continue']) $(id).addEventListener('click', closeNasaPhoto);
$('nasa-photo').addEventListener('cancel', event => { event.preventDefault(); closeNasaPhoto(); });
window.addEventListener('keydown', handleNasaPhotoKeyDown, true);
window.addEventListener('keyup', handleNasaPhotoKeyUp, true);

window.addEventListener('keydown', event => {
  if ($('mission-files').open || $('nasa-photo').open || $('completion-certificate').open) return;
  if (!$('credits-screen').hidden) {
    if(event.code==='Escape'){event.preventDefault();if(!event.repeat)closeCredits();return;}
    if(event.target instanceof Element&&event.target.closest('button,a')){if(event.repeat&&['Space','Enter','NumpadEnter'].includes(event.code))event.preventDefault();return;}
    if(['Space','KeyP','KeyF','ArrowDown','ArrowUp',...interactionKeys].includes(event.code)){
      event.preventDefault();if(event.repeat)return;
      if(['Space','KeyP'].includes(event.code))$('credits-pause').click();
      else if(event.code==='KeyF')$('credits-fast').click();else creditStep(event.code==='ArrowUp'?-1:1);
    }
    return;
  }
  if(difficultyOpen){
    if(event.code==='Escape'){event.preventDefault();if(!event.repeat)closeDifficulty();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(event.code)){
      event.preventDefault();if(event.repeat)return;const ids=Object.keys(DIFFICULTIES),direction=['ArrowLeft','ArrowUp','KeyA','KeyW'].includes(event.code)?-1:1;
      difficultyChoice=ids[(ids.indexOf(difficultyChoice)+direction+ids.length)%ids.length];updateDom(performance.now());focusGame();return;
    }
    if(interactionKeys.includes(event.code)){
      if(event.target===$('difficulty-title'))return;
      event.preventDefault();if(!event.repeat&&!blockedUntilRelease.has(event.code)){blockedUntilRelease.add(event.code);launchDifficulty(difficultyChoice);}return;
    }
    return;
  }
  if (blockedUntilRelease.has(event.code)) { if ([...interactionKeys, 'Space'].includes(event.code)) event.preventDefault(); return; }
  if (handleStageKey(event)) return;
  if (event.code === 'Escape') { event.preventDefault(); if (!event.repeat) pause(); return; }
  // Native activation stays usable, but holding a key cannot skip crew choices.
  if (event.target instanceof Element && event.target.closest('button,a,input,select,textarea')) {
    if(interactionKeys.includes(event.code)&&!event.repeat&&event.target.closest('#action-cue')&&game.state.prompt?.key==='HOLD E'){event.preventDefault();startAudio();held.add(event.code);focusGame();return;}
    if(event.code==='KeyE'&&!event.repeat&&event.target.closest('#action-cue')){event.preventDefault();$('action-cue').click();return;}
    if (event.repeat && ['Enter','NumpadEnter','Space'].includes(event.code)) event.preventDefault();
    return;
  }
  if (game.state.phase === 'title') {
    if (event.code === 'Enter' || event.code === 'NumpadEnter' || event.code === 'Space') { event.preventDefault(); start(); }
    return;
  }
  if (game.state.paused || game.state.story || game.state.phase === 'complete') return;
  if (['Space', 'Enter', 'NumpadEnter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  if (event.code === 'KeyR' && !event.repeat) { retry(); return; }
  if (!held.has(event.code)) {
    if (event.code === 'Space') jump = true;
    if (interactionKeys.includes(event.code) && !event.repeat && !interactionKeys.some(code => held.has(code))) interact = true;
  }
  held.add(event.code);
});
window.addEventListener('keyup', event => { held.delete(event.code); blockedUntilRelease.delete(event.code); });
window.addEventListener('focus',()=>{pageFocused=true;});
window.addEventListener('blur', () => { pageFocused=false;clearInput(); if (game.state.phase !== 'title' && game.state.phase !== 'complete' && !game.state.paused) { game.togglePause(); updateDom(performance.now()); } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInput(); if (game.state.phase !== 'title' && game.state.phase !== 'complete' && !game.state.paused) game.togglePause(); } });

function updateStory(state) {
  const story = state.story;
  $('story-screen').dataset.scene = state.phase;
  const visible = Boolean(story) && !state.paused && !$('mission-files').open && $('credits-screen').hidden;
  $('story-screen').hidden = !visible;
  if (!story) { storySignature = ''; storyReference = null; return; }
  const signature = JSON.stringify(story);
  if (signature === storySignature && story === storyReference) return;
  storySignature = signature; storyReference = story;
  clearInput();
  $('story-speaker').textContent = crewSpeaker(story.speaker || 'Crew channel');
  $('story-text').textContent = story.text || '';
  portrait($('story-portrait'), story.speaker || 'Crew', crewExpression(state,story));
  const choices = story.choices?.length ? story.choices : [{ id: 'continue', label: 'Ready' }];
  $('story-choices').replaceChildren(...choices.map((choice, index) => {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'story-choice'; button.dataset.choice = choice.id;
    button.disabled=Boolean(choice.disabled);
    const symbol = document.createElement('span'); symbol.className = 'choice-symbol'; symbol.setAttribute('aria-hidden', 'true'); symbol.textContent = choices.length === 1 ? '▶' : String(index + 1);
    const content = document.createElement('span');
    const label = document.createElement('strong'); label.textContent = choice.label;
    content.append(label);
    if (choice.detail) { const detail = document.createElement('small'); detail.textContent = choice.detail; content.append(detail); }
    button.append(symbol, content);
    button.addEventListener('click', () => {
      if (game.state.story !== story) return;
      clearInput();
      game.chooseStory(choice.id);
      updateDom(performance.now()); focusGame();
    });
    return button;
  }));
  if (visible) $('story-choices').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

function updateDom(now) {
  const state = game.state, title = state.phase === 'title';
  state.reducedMotion = reducedMotion;
  $('game-shell').classList.toggle('gentle-motion', reducedMotion);
  $('game-shell').classList.toggle('stage5-active', state.phase==='leak');
  $('nasa-photo-sound').setAttribute('aria-pressed',String(audio.muted));
  $('nasa-photo-sound').textContent=audio.muted?'Unmute':'Mute sound';
  $('motion').setAttribute('aria-pressed', String(reducedMotion));
  $('motion').disabled = systemMotion.matches;
  $('motion-value').textContent = systemMotion.matches ? 'On (system)' : reducedMotion ? 'On' : 'Off';
  if(state.phase==='homecoming'&&state.homecoming?.phase==='credits'&&creditsMission!==game&&$('credits-screen').hidden&&!$('nasa-photo').open)showCredits(true);
  const credits = !$('credits-screen').hidden;
  $('difficulty-screen').hidden=!difficultyOpen;
  for(const profile of Object.values(DIFFICULTIES))$(`difficulty-${profile.id}`).setAttribute('aria-pressed',String(difficultyChoice===profile.id));
  canvas.inert = title || difficultyOpen || credits || state.paused || Boolean(state.story) || $('mission-files').open || state.phase === 'complete';
  $('flight-header').inert = credits || state.paused || Boolean(state.story) || $('mission-files').open;
  $('title-screen').hidden = !title || difficultyOpen || credits;
  const stageBusy = Boolean(leakState()?.task || leakState()?.repairOpen || leakState()?.activeDiscovery || leakState()?.setback);
  $('flight-header').hidden = title || difficultyOpen || state.phase === 'homecoming' || state.phase === 'complete' || Boolean(state.chapter?.drillOpen) || Boolean(state.stationChallenge) || Boolean(state.chapter?.view?.repair) || credits;
  $('pause-screen').hidden = !state.paused || title || $('mission-files').open || credits;
  $('finish-screen').hidden = state.phase !== 'complete' || !state.homecoming?.completed || (state.endingTime || 0) < 3.5 || credits;
  if(state.phase==='complete'){
    renderEnding(state);
    const flags=state.mission.flags;
    const stars=missionStars(state);
    $('mission-stars').textContent=Array.from({length:3},(_,i)=>i<stars?'★':'☆').join(' ');
    $('mission-stars').setAttribute('aria-label',`${stars} of 3 mission stars`);
    $('finish-subtitle').textContent=`Crew home. ${state.mission.discoveries.length} discoveries. ${flags.sampleSealed?'A sealed sample from Mars.':'Science for the next explorers.'}`;
  }
  $('certificate-sound').textContent = audio.muted ? 'Sound: off' : 'Sound: on';
  $('certificate-sound').setAttribute('aria-pressed', String(audio.muted));
  certificate.update(state, !$('finish-screen').hidden && !$('mission-files').open && !$('nasa-photo').open && !state.paused && !document.hidden && pageFocused);

  const fallback = state.phase === 'descent' ? {number:1,title:'Hello, Mars!',difficulty:'calm'} : state.phase === 'leak' ? {number:5,title:'Oxygen!!!',difficulty:'tough'} : {number:2,title:'Anybody home?',difficulty:'steady'};
  const stage = state.stageLabel || fallback;
  $('stage-number').textContent = `Stage ${stage.number}`;
  $('current-difficulty').textContent = `${difficultyRules(state.mission?.settings?.difficulty).label} mission`;
  $('stage-title').textContent = stage.title;
  const readyStars=gradeStage(state.phase,state);
  $('stage-rating').hidden=readyStars<2||Boolean(state.story);
  $('stage-rating').textContent=`Ready ${'★'.repeat(readyStars)}${'☆'.repeat(3-readyStars)}`;
  $('chapter').dataset.difficulty = stage.difficulty || 'steady';
  $('chapter').classList.toggle('chapter-arrival', now - chapterChangedAt < 2400 && !title);
  $('stage-difficulty').textContent = ({calm:'● ○ ○',steady:'● ● ○',tough:'● ● ●'})[stage.difficulty] || '● ● ○';
  $('stage-difficulty').setAttribute('aria-label', `${stage.difficulty || 'steady'} challenge`);
  const routeMessage=state.routeChallenge?.warning?state.routeChallenge.message:'';
  const priorityFeedback=Boolean(routeMessage)||Boolean(state.messagePriority)&&state.messageTime>0;
  const message = !title && !credits && !state.paused && !state.story && !state.stationChallenge && !state.chapter?.view?.repair && (!state.prompt || priorityFeedback) && (!state.discovery || priorityFeedback) && !state.chapter?.drillOpen && state.phase !== 'complete' && (routeMessage||state.messageTime>0) ? routeMessage||state.message : '';
  renderCaption(stageBusy ? '' : message,state);
  $('caption').classList.toggle('visible', Boolean(message) && !stageBusy);
  const chapterPrompt=!['surface','interior','handover'].includes(state.phase)&&state.prompt&&!state.story&&!state.paused&&!credits&&!state.chapter?.drillOpen&&!state.stationChallenge&&!state.chapter?.view?.repair&&!message&&!stageBusy;
  $('action-cue').hidden=!chapterPrompt;
  if(chapterPrompt){$('action-label').textContent=state.prompt.label;$('action-cue').querySelector('kbd').textContent=state.prompt.key==='HOLD E'?'Hold E / Enter':'E / Enter';}
  $('discovery-open').hidden=stageBusy||!state.discovery||Boolean(state.story)||state.paused||Boolean(state.prompt)||Boolean(message)||Boolean(state.chapter?.drillOpen)||Boolean(state.stationChallenge)||Boolean(state.chapter?.view?.repair)||state.phase==='complete'||credits;
  if(state.discovery){$('discovery-title').textContent='✦ '+(state.discovery.title||'New discovery');$('discovery-fact').textContent=state.discovery.text||'';}
  $('control-hint').hidden = !preferences.hints || !['descent','surface','interior'].includes(state.phase) || title || state.paused || Boolean(state.story) || Boolean(state.stationChallenge) || state.phase === 'complete' || Boolean(state.chapter?.drillOpen) || Boolean(state.prompt) || Boolean(message) || Boolean(state.discovery) || credits;
  $('retry').disabled=state.phase==='ice'&&!state.chapter.drillOpen;
  $('retry').firstChild.textContent=state.phase==='ice'?(state.chapter.drillOpen?'New drill attempt ':'Notes and supplies kept '):'Retry checkpoint ';
  $('control-hint').style.opacity = state.phase === 'descent' || now < hintUntil ? '1' : '0';
  const controls = state.phase === 'descent' ? '<kbd>A D</kbd><span>or</span><kbd>← →</kbd><span>Steer</span><kbd>Space</kbd><span>Thrust</span>' : '<kbd>WASD</kbd><span>or</span><kbd>Arrows</kbd><span>Move</span><kbd>E</kbd><span>or</span><kbd>Enter</kbd><span>Use</span>';
  if ($('control-hint').innerHTML !== controls) $('control-hint').innerHTML = controls;
  $('game-shell').classList.toggle('cinematic', title);
  updateStory(state);
  updateStageDom();
  observeMissionPhotos();
}

// Stage 5 uses the authored patch and equipment actions; the campaign owns time and movement.
function stageAction(action, repair = false) {
  const leak = leakState();
  if (!leak || game.state.paused || game.state.story || leak.activeDiscovery || $('nasa-photo').open || $('mission-files').open) return;
  startAudio();
  if (repair) repairDemo(leak, action); else operateDemo(leak, action);
  clearInput(); updateDom(performance.now()); focusGame();
}
function handleStageKey(event) {
  const leak = leakState();
  if (!leak || game.state.paused || game.state.story) return false;
  if (leak.activeDiscovery) { event.preventDefault(); return true; }
  if (!leak.task && !leak.repairOpen && !leak.setback) return false;
  if (event.code === 'KeyR' && !event.repeat) { event.preventDefault(); retry(); return true; }
  if (event.code === 'Escape') {
    event.preventDefault(); if (!event.repeat && !leak.setback) stageAction({cancel:true}, leak.repairOpen); return true;
  }
  // Keep native button activation accessible, including Enter on a selected station action.
  if (['Enter','NumpadEnter','Space','Tab'].includes(event.code) && event.target instanceof Element && event.target.closest('button,a,input')) {
    if (event.repeat && event.code !== 'Tab') event.preventDefault(); return true;
  }
  const keys = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Digit1','Digit2','Digit3',...interactionKeys];
  if (!keys.includes(event.code)) return true;
  event.preventDefault();
  if (event.repeat && (!leak.repairOpen || !event.code.startsWith('Arrow'))) return true;
  blockedUntilRelease.add(event.code);
  if (leak.repairOpen) {
    if (interactionKeys.includes(event.code)) stageAction({confirm:true}, true);
    else if (event.code.startsWith('Digit')) stageAction({tab:Number(event.code.slice(-1))-1}, true);
    else stageAction({moveX:event.code==='ArrowLeft'?-7:event.code==='ArrowRight'?7:0,moveY:event.code==='ArrowUp'?-7:event.code==='ArrowDown'?7:0}, true);
  } else if (leak.task === 'oxygen') {
    if (event.code === 'Digit1') stageAction({water:true});
    else if (event.code === 'Digit2') stageAction({route:true});
    else if (event.code === 'Digit3' || interactionKeys.includes(event.code)) stageAction({pulse:true});
  } else if (leak.task === 'heat') {
    if (event.code === 'Digit1') stageAction({sensor:true});
    else if (event.code === 'ArrowLeft') stageAction({power:Math.max(0,leak.heaterPower-1)});
    else if (event.code === 'ArrowRight') stageAction({power:Math.min(2,leak.heaterPower+1)});
    else if (interactionKeys.includes(event.code)) stageAction({lock:true});
  }
  return true;
}
function updateStageDom() {
  const leak = leakState(), available = Boolean(leak) && !game.state.story && !game.state.paused && !$('mission-files').open && !leak.activeDiscovery;
  const panel = available ? leak.setback ? 'setback' : leak.repairOpen ? 'repair' : leak.task ? 'systems' : '' : '';
  for (const id of ['repair','systems','setback']) $('s5-'+id).hidden = panel !== id;
  if (stagePanel !== panel) {
    stagePanel = panel; clearInput();
    // Canvas receives station shortcuts; native buttons remain available by Tab or touch.
    if (panel) canvas.focus({preventScroll:true});
  }
  if (!available) return;
  if (leak.repairOpen) {
    $('s5-patch-piece').style.transform = `translate(${leak.patchX}px,${leak.patchY}px)`;
    $('s5-patch-piece').classList.toggle('aligned',leak.patchAligned);
    $('s5-patch-instruction').textContent = leak.patchAligned ? 'Secure the three tabs. Then check the seal.' : 'Slide the patch onto the outline. Arrows move; Enter fits.';
    $('s5-confirm-patch').textContent = leak.patchAligned ? 'Check seal →' : 'Fit patch →';
    for (const button of document.querySelectorAll('#s5-repair [data-tab]')) {
      const secured = leak.tabs[Number(button.dataset.tab)]; button.disabled = !leak.patchAligned;
      button.classList.toggle('secured',secured); button.setAttribute('aria-pressed',String(secured));
    }
  }
  if (!leak.task) return;
  const oxygen = leak.task === 'oxygen';
  $('s5-oxygen-task').hidden = !oxygen; $('s5-heat-task').hidden = oxygen;
  $('s5-station-eyebrow').textContent = oxygen ? 'OXYGEN GENERATION ASSEMBLY' : 'MLI + ELECTRIC HEATER';
  $('s5-station-title').textContent = oxygen ? 'Make breathing air.' : 'Catch the cozy zone.';
  $('s5-station-supplies').textContent = `O₂ ${Math.round(leak.oxygen)} · Water ${Math.floor(leak.water)} · Battery ${Math.floor(leak.battery)} · Mistakes ${leak.mistakes}`;
  $('s5-station-message').textContent = leak.taskMessage;
  $('s5-connect-water').classList.toggle('connected',leak.waterConnected);
  $('s5-connect-water').textContent = leak.waterConnected ? 'Water feed ✓' : '1 · Connect water';
  $('s5-gas-paths').classList.toggle('correct',leak.gasRoute===1);
  $('s5-gas-paths').children[0].textContent = leak.gasRoute===1 ? 'O₂ → cabin' : 'O₂ → recycle';
  $('s5-gas-paths').children[1].textContent = leak.gasRoute===1 ? 'H₂ → recycle' : 'H₂ → cabin';
  $('s5-cell-needle').style.left = `${leak.cellNeedle*100}%`;
  $('s5-connect-sensor').classList.toggle('connected',leak.sensorConnected);
  $('s5-connect-sensor').textContent = leak.sensorConnected ? 'Sensor online ✓' : '1 · Connect sensor';
  $('s5-heat-needle').style.left = `${Math.max(0,Math.min(100,(leak.temperature-10)/90*100))}%`;
  for (const button of document.querySelectorAll('#s5-systems [data-power]')) {
    const selected = Number(button.dataset.power) === leak.heaterPower;
    button.classList.toggle('selected',selected); button.setAttribute('aria-pressed',String(selected));
  }
}
$('s5-confirm-patch').addEventListener('click', () => stageAction({confirm:true},true));
$('s5-cancel-patch').addEventListener('click', () => stageAction({cancel:true},true));
for (const button of document.querySelectorAll('#s5-repair [data-tab]')) button.addEventListener('click', () => stageAction({tab:Number(button.dataset.tab)},true));
for (const button of document.querySelectorAll('#s5-repair [data-shift]')) button.addEventListener('click', () => {
  const [moveX,moveY] = button.dataset.shift.split(',').map(Number); stageAction({moveX,moveY},true);
});
$('s5-patch-piece').addEventListener('pointerdown',event => {
  if (!leakState()?.repairOpen || leakState().patchAligned) return;
  event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); patchDrag={x:event.clientX,y:event.clientY};
});
$('s5-patch-piece').addEventListener('pointermove',event => {
  if (!patchDrag) return;
  stageAction({moveX:event.clientX-patchDrag.x,moveY:event.clientY-patchDrag.y},true);
  patchDrag={x:event.clientX,y:event.clientY};
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) $('s5-patch-piece').addEventListener(type,()=>{patchDrag=null;});
for (const [id,action] of Object.entries({'connect-water':{water:true},'gas-route':{route:true},'split-batch':{pulse:true},'connect-sensor':{sensor:true},'lock-heat':{lock:true},'close-system':{cancel:true}})) $('s5-'+id).addEventListener('click',()=>stageAction(action));
for (const button of document.querySelectorAll('#s5-systems [data-power]')) button.addEventListener('click',()=>stageAction({power:Number(button.dataset.power)}));
$('s5-retry-setback').addEventListener('click',retry);
$('nasa-photo-journal').addEventListener('click',openFiles);
$('nasa-photo-sound').addEventListener('click',()=>{startAudio();$('sound').click();updateDom(performance.now());$('nasa-photo-sound').focus({preventScroll:true});});
// HOLD E uses pointer capture so a touch hold stops reliably on release or cancel.
$('action-cue').addEventListener('pointerdown',event=>{
  if (!leakState() || game.state.paused || leakState().activeDiscovery || game.state.prompt?.key!=='HOLD E') return;
  event.preventDefault(); startAudio(); clearInput(); blockedUntilRelease.delete('KeyE'); held.add('KeyE');
  event.currentTarget.setPointerCapture(event.pointerId);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) $('action-cue').addEventListener(type,()=>held.delete('KeyE'));
window.addEventListener('pagehide',()=>stageAudio.dispose());

function frame(now) {
  const dt = Math.min((now - (lastTime || now)) / 1000, .05); lastTime = now;
  const input = { left: held.has('KeyA') || held.has('ArrowLeft'), right: held.has('KeyD') || held.has('ArrowRight'),
    thrust: held.has('Space'), jump, up: held.has('KeyW') || held.has('ArrowUp'), down: held.has('KeyS') || held.has('ArrowDown'), interact, use: interactionKeys.some(code => held.has(code)),pointer:pointer||(game.state.stationChallenge?.kind==='seal'?sealPointer:null) };
  game.update(dt, input);
  tickCredits(dt);
  jump = false; interact = false;pointer=null;
  if (previousPhase !== game.state.phase) { previousPhase = game.state.phase; hintUntil = now + 14000; chapterChangedAt = now; }
  renderer.render(game.state, dt);
  audio.update(game.state, input.thrust);
  const leak = leakState();
  if (leak) leak.paused = game.state.paused || Boolean(game.state.story);
  stageAudio.update(leak || {paused:true,phase:'complete'}, {started:Boolean(leak),muted:audio.muted || !pageFocused || document.hidden});
  updateDom(now);
  requestAnimationFrame(frame);
}
Object.defineProperty(window, '__mission', { value: Object.freeze({
  get snapshot() { return structuredClone(game.state); },
  get stageAudioStatus() { return stageAudio.status(); },
  get version() { return 'red-horizon-story-3'; }
}) });
requestAnimationFrame(frame);
