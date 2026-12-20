import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createDemo,dismissDiscovery,LEAK_DISCOVERIES} from './stage5-challenge.js';

const main = await readFile(new URL('./main.js', import.meta.url), 'utf8');
const cards = JSON.parse(await readFile(new URL('./data/science-cards.json', import.meta.url), 'utf8'));
function fixture() {
  const block = main.match(/\/\/ NASA PHOTO HELPERS START\n([\s\S]*?)\/\/ NASA PHOTO HELPERS END/);
  assert.ok(block, 'photo helpers are present in the actual main entry');
  const nodes = new Map();
  const context = {SCIENCE_CARDS:cards, LEAK_DISCOVERIES, dismissDiscovery, Set, document:{activeElement:null}, performance:{now:()=>10},
    game:{state:{phase:'surface',paused:false,story:null,mission:{flags:{},stageResults:{}}},togglePause(){this.state.paused=!this.state.paused;}},
    held:new Set(),blockedUntilRelease:new Set(),clears:0,refreshes:0,focuses:0,preloads:0};
  context.leakState = () => context.game.state.phase==='leak' ? context.game.state.leak : null;
  context.Image=class {constructor(){context.preloads++;}decode(){return Promise.resolve();}};
  for (const id of ['nasa-photo','nasa-photo-image','nasa-photo-fact','nasa-photo-credit','nasa-photo-title','nasa-photo-caption','nasa-photo-provenance','nasa-photo-image-source','nasa-photo-journal','nasa-photo-sound','nasa-photo-source','nasa-photo-continue','nasa-photo-close','mission-files','credits-screen']) {
    const classes=new Set();
    nodes.set(id,{dataset:{},open:false,hidden:true,isConnected:true,textContent:'',classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name)},decode(){return Promise.resolve();},removeAttribute(name){delete this[name];},focus(){context.document.activeElement=this;},showModal(){this.open=true;},close(){this.open=false;}});
  }
  context.$ = id => nodes.get(id);
  context.clearInput = () => {context.clears++;for(const key of context.held)context.blockedUntilRelease.add(key);context.held.clear();};
  context.updateDom = () => context.refreshes++;
  context.focusGame = () => context.focuses++;
  vm.createContext(context);
  const api = vm.runInContext(block[1]+'\n({observeMissionPhotos,openNasaPhoto,closeNasaPhoto,handleNasaPhotoKeyDown,handleNasaPhotoKeyUp,PHOTO_MOMENTS})',context);
  api.observeMissionPhotos();
  return {context,nodes,api};
}
const key = (code,repeat=false,target=null) => ({code,repeat,target,prevented:false,stopped:false,preventDefault(){this.prevented=true;},stopImmediatePropagation(){this.stopped=true;}});

test('five photo moments use intact local images and one fact of at most 18 words', async () => {
  const {api}=fixture();assert.equal(api.PHOTO_MOMENTS.length,5);
  const images=[];
  for(const moment of api.PHOTO_MOMENTS){
    assert.ok(moment.text.trim().split(/\s+/).length<=18);
    const card=cards.find(card=>card.id===moment.cardId);assert.ok(card?.image&&card.credit&&card.sourceUrl);
    const image=await readFile(new URL(card.image,import.meta.url));assert.equal(image[0],255);assert.equal(image[1],216);
    images.push(card.image);
  }
  assert.equal(new Set(images).size,5);
  const css=await readFile(new URL('./style.css',import.meta.url),'utf8');assert.match(css,/#nasa-photo-image\s*\{[^}]*object-fit:\s*contain/s);
  const html=await readFile(new URL('./index.html',import.meta.url),'utf8');assert.match(html,/<dialog[^>]+id="nasa-photo"[^>]+aria-describedby="nasa-photo-fact"/);
});
test('completed milestones show once per game, survive retry and reset on replay',()=>{
  const {context:c,nodes:n,api:a}=fixture();
  c.game.state.mission.stageResults.descent={stars:2};a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,true);assert.equal(c.game.state.paused,true);
  a.closeNasaPhoto();assert.equal(c.game.state.paused,false);a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,false);
  c.game.state.mission=structuredClone(c.game.state.mission);a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,false);
  c.game={state:structuredClone(c.game.state),togglePause(){this.state.paused=!this.state.paused;}};a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,true);
});
test('photo waits for existing reading and preserves a preexisting pause and story',()=>{
  const {context:c,nodes:n,api:a}=fixture();const story={id:'welcome'};
  c.game.state.story=story;c.game.state.mission.stageResults.descent={stars:2};a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,false);
  c.game.state.paused=true;a.openNasaPhoto(a.PHOTO_MOMENTS[0]);a.closeNasaPhoto();assert.equal(c.game.state.paused,true);assert.equal(c.game.state.story,story);
  c.game.state.paused=false;c.game.state.story=null;n.get('mission-files').open=true;a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,false);
  n.get('mission-files').open=false;a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,true);
});
test('dismissal resumes immediately and E/Enter/X cannot spill into gameplay until release',()=>{
  for(const code of ['KeyE','Enter','NumpadEnter','KeyX','Escape']){
    const {context:c,nodes:n,api:a}=fixture();a.openNasaPhoto(a.PHOTO_MOMENTS[0]);
    const held=key(code,true);assert.equal(a.handleNasaPhotoKeyDown(held),true);assert.equal(n.get('nasa-photo').open,true);
    const press=key(code);a.handleNasaPhotoKeyDown(press);assert.equal(n.get('nasa-photo').open,false);assert.equal(c.game.state.paused,false);assert.ok(press.prevented&&press.stopped);
    const repeat=key(code,true);assert.equal(a.handleNasaPhotoKeyDown(repeat),true);assert.ok(repeat.stopped);assert.ok(c.blockedUntilRelease.has(code));
    const release=key(code);assert.equal(a.handleNasaPhotoKeyUp(release),true);assert.ok(release.stopped);assert.equal(c.blockedUntilRelease.has(code),false);
    assert.equal(a.handleNasaPhotoKeyDown(key(code)),false);
  }
});
test('photo captures movement/retry, clears held controls and leaves the existing gallery intact',()=>{
  const {context:c,nodes:n,api:a}=fixture();c.held.add('KeyW');a.openNasaPhoto(a.PHOTO_MOMENTS[0]);assert.equal(c.held.size,0);assert.ok(c.blockedUntilRelease.has('KeyW'));
  for(const code of ['KeyW','KeyR','Space']){const event=key(code);assert.equal(a.handleNasaPhotoKeyDown(event),true);assert.ok(event.stopped);assert.equal(n.get('nasa-photo').open,true);}
  assert.match(main,/function renderScience\(/);assert.match(main,/\$\('science-reference'\)\.replaceChildren/);
  assert.match(main,/window\.addEventListener\('keydown', handleNasaPhotoKeyDown, true\)/);
  assert.match(main,/window\.addEventListener\('keyup', handleNasaPhotoKeyUp, true\)/);
});
test('queued milestone photos keep modal focus and their own pause until the last dismissal',()=>{
  const {context:c,nodes:n,api:a}=fixture();
  c.updateDom=()=>a.observeMissionPhotos();
  c.game.state.mission.stageResults={descent:{stars:2},solar:{stars:2}};
  a.observeMissionPhotos();a.closeNasaPhoto();
  assert.equal(n.get('nasa-photo').open,true);assert.equal(c.game.state.paused,true);assert.equal(c.focuses,0);
  a.closeNasaPhoto();assert.equal(n.get('nasa-photo').open,false);assert.equal(c.game.state.paused,false);assert.equal(c.focuses,1);
});
test('completed chapters earn photos even when a harder mission has no perfect rating',()=>{
 const {context:c,nodes:n,api:a}=fixture();c.game.state.flight={completed:true};
 a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,true);
});
test('photo preloads once and remains paused and dismissible while its image decodes',async()=>{
  const {context:c,nodes:n,api:a}=fixture();assert.equal(c.preloads,5);a.observeMissionPhotos();assert.equal(c.preloads,5);
  const image=n.get('nasa-photo-image');let decoded;image.decode=()=>new Promise(resolve=>{decoded=resolve;});
  image.classList.add('photo-ready');a.openNasaPhoto(a.PHOTO_MOMENTS[0]);
  assert.equal(image.classList.contains('photo-ready'),false);assert.equal(c.game.state.paused,true);assert.equal(n.get('nasa-photo').open,true);
  a.handleNasaPhotoKeyDown(key('Enter'));assert.equal(c.game.state.paused,false);assert.equal(n.get('nasa-photo').open,false);
  decoded();await Promise.resolve();await Promise.resolve();assert.equal(image.classList.contains('photo-ready'),false);
});
test('stale image decoding cannot flash the old milestone and reduced motion disables the incoming fade',async()=>{
  const {nodes:n,api:a}=fixture();const image=n.get('nasa-photo-image');const decoders=[];
  image.decode=()=>new Promise(resolve=>decoders.push(resolve));
  a.openNasaPhoto(a.PHOTO_MOMENTS[0]);a.closeNasaPhoto();a.openNasaPhoto(a.PHOTO_MOMENTS[1]);
  decoders[0]();await Promise.resolve();await Promise.resolve();assert.equal(image.classList.contains('photo-ready'),false);
  decoders[1]();await Promise.resolve();await Promise.resolve();assert.equal(image.classList.contains('photo-ready'),true);
  const css=await readFile(new URL('./style.css',import.meta.url),'utf8');
  assert.match(css,/nasa-photo-arrive \.28s/);assert.match(css,/@media\s*\(prefers-reduced-motion:reduce\)[^\n]*animation:none/);
});


test('Stage5 card maps photo metadata and explicit Continue advances the unread queue',()=>{
  const {context:c,nodes:n,api:a}=fixture();
  c.game.state.phase='leak';const leak=c.game.state.leak=createDemo();
  leak.discoveries=['seal','pressure'];leak.discoveryQueue=['seal','pressure'];leak.activeDiscovery='seal';
  c.updateDom=()=>a.observeMissionPhotos();a.observeMissionPhotos();
  assert.equal(n.get('nasa-photo').dataset.owner,'stage5');assert.equal(c.game.state.paused,false);
  assert.equal(n.get('nasa-photo-image').src,LEAK_DISCOVERIES.seal.image.path);
  assert.equal(n.get('nasa-photo-image').alt,LEAK_DISCOVERIES.seal.image.alt);
  assert.equal(n.get('nasa-photo-caption').textContent,LEAK_DISCOVERIES.seal.image.caption);
  assert.equal(n.get('nasa-photo-credit').textContent,LEAK_DISCOVERIES.seal.image.credit);
  assert.equal(n.get('nasa-photo-image-source').href,LEAK_DISCOVERIES.seal.image.sourceUrl);
  assert.equal(n.get('nasa-photo-source').href,LEAK_DISCOVERIES.seal.sourceUrl);
  a.handleNasaPhotoKeyDown(key('Enter'));assert.deepEqual(leak.readDiscoveries,['seal']);
  assert.equal(leak.activeDiscovery,'pressure');assert.equal(n.get('nasa-photo').open,true);
  a.handleNasaPhotoKeyUp(key('Enter'));a.handleNasaPhotoKeyDown(key('Space'));
  assert.deepEqual(leak.readDiscoveries,['seal','pressure']);assert.equal(n.get('nasa-photo').open,false);
  assert.equal(c.game.state.paused,false);
});
test('Stage5 photo closing cannot release a later manual pause or mark a paused card read',()=>{
  const {context:c,nodes:n,api:a}=fixture();c.game.state.phase='leak';
  const leak=c.game.state.leak=createDemo();leak.discoveries=['insulation'];leak.discoveryQueue=['insulation'];leak.activeDiscovery='insulation';
  a.observeMissionPhotos();c.game.state.paused=true;leak.paused=true;a.closeNasaPhoto();
  assert.equal(c.game.state.paused,true);assert.equal(leak.activeDiscovery,'insulation');assert.deepEqual(leak.readDiscoveries,[]);
  c.game.state.paused=false;leak.paused=false;a.observeMissionPhotos();assert.equal(n.get('nasa-photo').open,true);
});
test('mission journal above a Stage5 photo keeps its native keyboard controls',()=>{
  const {nodes:n,api:a}=fixture();a.openNasaPhoto(a.PHOTO_MOMENTS[0]);n.get('mission-files').open=true;
  const event=key('Enter');assert.equal(a.handleNasaPhotoKeyDown(event),false);assert.equal(event.prevented,false);
});
