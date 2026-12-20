import {CAMPAIGN_PHASES,STAGE_LABELS,createMission,story,enterChapter,chooseCampaign,updateCampaign,retryCampaign,awardChapterDiscoveries,startStageAttempt,recordStageResult,finishCampaignStation} from './campaign.js';
import {createStationChallenge,updateStationChallenge} from './station-challenges.js';
import {finishHomecomingCredits} from './homecoming.js';
import {createRelayCamera,updateRelayCamera} from './relay-camera.js';
import {createOpening, updateOpening} from './opening.js';
import {chapterStory, recordChapter} from './narrative.js';
import {difficultyRules, createMissionSeed} from './difficulty.js';
import {advanceRouteChallenge} from './route-bridge.js';
// All distances, resources and timings are fictional game balance values.
export const WORLD = Object.freeze({width: 3200, height: 720, groundY: 520});
export const PADS = Object.freeze([
  {id: 'backup', name: 'Backup pad', x: 650, y: 520, w: 360},
  {id: 'habitat', name: 'Habitat pad', x: 1850, y: 520, w: 360}
]);
// These broad beacons and reserve thrusters are invented training-game rules,
// not a calculated Mars trajectory, atmosphere model or radiation dose.
export const APPROACH_GATES = Object.freeze([
  {id:'canyon', x:940, y:110, radius:65, label:'Ease left'},
  {id:'ridge', x:1040, y:185, radius:65, label:'Follow the curve'},
  {id:'crater', x:1220, y:265, radius:65, label:'Stay with the glow'},
  {id:'home', x:1390, y:345, radius:65, label:'Home ahead'},
  {id:'final', x:1390, y:420, radius:60, label:'Choose a pad'}
]);
export const FLIGHT_CONFIG = Object.freeze({
  startX:1120, startY:45, steerAcceleration:82, maxSideSpeed:82,
  steeringDrag:2, gravity:9, thrustAcceleration:22, maxDownSpeed:15,
  maxUpSpeed:25, fuelBurn:1.4, steeringFuelBurn:.18,
  recoveryDelay:8, gateRecoveryDelay:21, reserveAcceleration:110,
  courseShelf:.55, finalShelf:28
});
export function flightGate(gameOrState, index) {
  const s=gameOrState.state || gameOrState;
  const gate=APPROACH_GATES[index ?? s.flight?.gateIndex ?? 0];
  if(!gate)return null;
  const rules=difficultyRules(s.mission?.settings?.difficulty);
  return {...gate,radius:gate.radius*rules.flight.gateRadiusMultiplier};
}
export const PLATFORMS = Object.freeze([
  {id: 'cargo', x: 1100, y: 490, w: 90, h: 30},
  {id: 'rocks', x: 1510, y: 480, w: 110, h: 40},
  {id: 'step', x: 1670, y: 498, w: 100, h: 22}
]);
export const TOPDOWN = Object.freeze({
  surfaceBounds: {left: 40, right: 920, top: 150, bottom: 500},
  interiorBounds: {left: 90, right: 880, top: 145, bottom: 480},
  surfaceObstacles: [{x:350,y:320,w:90,h:60}, {x:500,y:210,w:80,h:55}],
  interiorObstacles: [{x:360,y:235,w:80,h:70}, {x:620,y:235,w:100,h:50}]
});
export const OBJECTS = Object.freeze({
  battery: {x:150,y:400}, socket: {x:760,y:350}, airlock: {x:800,y:265},
  spare: {x:250,y:355}, powerSwitch: {x:490,y:210}, airUnit: {x:750,y:350},
  exit: {x:850,y:430}
});

export class Game {
  constructor({difficulty='normal', seed} = {}) {
    const mission=createMission();
    mission.settings={difficulty:difficultyRules(difficulty).id};
    Object.assign(mission.resources,difficultyRules(difficulty).entrySupplies);
    mission.seed=createMissionSeed(seed);
    this.state = {
      phase: 'title', paused: false, time: 0, phaseTime: 0,
      ship: {x: FLIGHT_CONFIG.startX, y: FLIGHT_CONFIG.startY, vx: 18, vy: 12, fuel: 100, landed: false,
        fault: false, thrusting: false, throttle: 0},
      player: {x:150,y:400,vx:0,vy:0,facing:1,facingY:0,grounded:true,
        carrying:null,jumpBuffer:0},
      camera: {x:720,y:-90},
      tasks: {batteryDelivered: false, powerRouted: false, spareCollected: false, airFixed: false},
      power: 'lights', air: 26, battery: 100, checkpoint: 'descent',
      prompt: null, message: '', messageTime: 0, endingTime: 0,
      stars: Array.from({length: 75}, (_, i) => ({x: (i * 173 + 81) % 960,
        y: (i * 79 + 19) % 270, size: i % 5 === 0 ? 2 : 1})),
      particles: [], batteryItem: {...OBJECTS.battery,carried:false,installed:false},
      spareItem: {...OBJECTS.spare,carried:false,installed:false},
      repairProgress: 0, interactionHeld: false, landingPad: null,
      landingAssist: false, crewVisible: false,
      flight:{gateIndex:0,gatesPassed:0,elapsed:0,assisted:false,completed:false,
        gateElapsed:0,bestDistance:100000,stalled:0,recovering:false,destination:null},
      opening:createOpening(),
      objective: 'Land on Mars', controls: 'A / D steer · SPACE fires the engine',
      mission,story:null,stageLabel:STAGE_LABELS.descent,repairJob:null,stationChallenge:null
    };
    this._checkpoint = null;
  }

  start() {
    if (this.state.phase !== 'title') return;
    this.state.phase = 'descent';
    startStageAttempt(this.state,'descent');
    this.state.objective = 'Follow the glowing approach beacons';
    story(this,'arrival','Emma · Commander','The storm is hiding our new home. Jack, keep the lights on. We’re coming in.',[{id:'begin',label:'I’ve got the controls',detail:'A / D steers. Tap Space to lift. Reserve thrusters help if you lose the path.'}]);
  }

  say(message, duration = 3.5, priority = false) {
    this.state.message = message;
    this.state.messageTime = duration;
    this.state.messagePriority = priority;
  }

  saveCheckpoint(label) {
    if(this.state.phase==='leak'&&this.state.leak?.setback)return;
    this.state.checkpoint = label;
    this._checkpoint = JSON.parse(JSON.stringify(this.state));
  }

  retry() {
    if (this.state.phase === 'title') return;
    this.state.stationChallenge=null;
    const attempts=structuredClone(this.state.mission.stageAttempts||{});
    const results=structuredClone(this.state.mission.stageResults||{});
    if(retryCampaign(this)){if(this.state.phase!=='ice'||this.state.chapter.drillOpen)startStageAttempt(this.state,this.state.phase,true);return;}
    if (this._checkpoint) {
      const discoveries=this.state.mission.discoveries;
      const learned=this.state.mission.narrative;
      const leakDiscoveries=this.state.leak?.discoveries||[];
      const leakRead=this.state.leak?.readDiscoveries||[];
      const leakMistakes=this.state.leak?.mistakes||0;
      this.state = JSON.parse(JSON.stringify(this._checkpoint));
      for(const card of discoveries)if(!this.state.mission.discoveries.some(x=>x.id===card.id))this.state.mission.discoveries.push(card);
      if(learned){
        const memory=this.state.mission.narrative ||= {version:1,visits:[],decisions:{}};
        memory.visits=[...new Set([...memory.visits,...learned.visits])];
        for(const [id,entry] of Object.entries(learned.decisions)){
          const saved=memory.decisions[id];
          // Keep a solved explanation. Counts are maxima, never replayed attempts.
          const latest=!saved || entry.resolved || (!saved.resolved&&entry.attempts>=saved.attempts)?entry:saved;
          memory.decisions[id]={...latest,resolved:!!(entry.resolved||saved?.resolved),
            attempts:Math.max(entry.attempts,saved?.attempts || 0),
            mistakes:Math.max(entry.mistakes,saved?.mistakes || 0)};
        }
      }
      if(this.state.leak?.discoveries)this.state.leak.discoveries=[...new Set([...this.state.leak.discoveries,...leakDiscoveries])];
      if(this.state.phase==='leak'&&this.state.leak?.readDiscoveries){
        const leak=this.state.leak;
        leak.readDiscoveries=[...new Set([...leak.readDiscoveries,...leakRead])];
        leak.mistakes=Math.max(leak.mistakes,leakMistakes);
        leak.discoveryQueue=leak.discoveries.filter(id=>!leak.readDiscoveries.includes(id));
        leak.activeDiscovery=leak.discoveryQueue[0]||'';
        leak.discoveryId=leak.activeDiscovery||null;leak.discoveryTime=leak.activeDiscovery?9:0;
        leak.audioSerial=0;leak.lastSound='';
      }
      this.state.paused = false;
      this.state.player.vx = this.state.player.vy = 0;
      this.state.player.jumpBuffer = 0;
      this.state.interactionHeld = false;
      this.state.mission.stageAttempts=attempts;this.state.mission.stageResults={...this.state.mission.stageResults,...results};
      startStageAttempt(this.state,this.state.phase,true);
      if(this.state.phase==='leak')this.state.mission.stageStats.leak.mistakes=this.state.leak.mistakes;
      this.say('Back at your last safe stop.', 2.5);
      this.refreshPrompt();
    } else {
      const fresh = new Game({difficulty:this.state.mission.settings.difficulty,seed:this.state.mission.seed});
      this.state = fresh.state;
      this.state.mission.stageAttempts=attempts;this.state.mission.stageResults=results;
      this.start();
      startStageAttempt(this.state,'descent',true);
    }
  }

  togglePause() {
    if (this.state.phase !== 'title') this.state.paused = !this.state.paused;
  }

  update(dt, input = {}) {
    const s = this.state;
    if (s.paused || s.story || s.phase === 'title' || !Number.isFinite(dt) || dt <= 0) return;
    if(s.stationChallenge){
      const task=s.stationChallenge;
      if(task.completed){s.stationChallenge=null;this.finishStation(task);}
      else if(task.kind==='relay')updateRelayCamera(task,dt,input);
      else updateStationChallenge(task,dt,input);
      return;
    }
    s.stageLabel=STAGE_LABELS[s.phase]||s.stageLabel;
    if(CAMPAIGN_PHASES.includes(s.phase)){updateCampaign(this,Math.min(dt,.05),input);advanceRouteChallenge(this,Math.min(dt,.05));return;}
    // A resumed tab never advances the world by the time it spent in the background.
    let remaining = Math.min(dt, .05);
    if (input.interact) this.interact();
    if(s.story||s.stationChallenge)return;
    s.interactionHeld = !!input.use;
    while (remaining > .000001) {
      if(s.story)break;
      const step = Math.min(remaining, 1 / 120);
      remaining -= step;
      s.time += step;
      s.phaseTime += step;
      s.messageTime = Math.max(0, s.messageTime - step);
      if (s.phase === 'descent') this.updateShip(step, input);
      else if (['surface','interior','handover','leak'].includes(s.phase)) this.updatePlayer(step, input);
      else if (s.phase === 'complete') s.endingTime += step;
      if (s.phase === 'interior') this.updateAir(step, input);
    }
    if (s.phase === 'descent') {
      const cameraX = Math.max(0,Math.min(WORLD.width-960,s.ship.x-400));
      s.camera.x += (cameraX-s.camera.x)*(1-Math.exp(-dt*6));
      const cameraY = Math.max(-90,Math.min(80,s.ship.y-150));
      s.camera.y += (cameraY-s.camera.y)*(1-Math.exp(-dt*6));
    } else { s.camera.x=0; s.camera.y=0; }
    this.refreshPrompt();
    advanceRouteChallenge(this,Math.min(dt,.05));
  }

  updateShip(dt, input) {
    const s = this.state, ship = s.ship, flight = s.flight, config = FLIGHT_CONFIG;
    const rules=difficultyRules(s.mission.settings.difficulty).flight;
    const side = Number(!!input.right) - Number(!!input.left);
    const gate = flightGate(s);
    flight.elapsed += dt;
    flight.gateElapsed += dt;
    const nearestPad = PADS.reduce((near,pad)=>Math.abs(pad.x-ship.x)<Math.abs(near.x-ship.x)?pad:near);
    const target = gate || PADS.find(pad=>pad.id===flight.destination) || nearestPad;
    const distance = Math.hypot(target.x-ship.x,target.y-ship.y);
    flight.stalled += dt;
    if(distance < flight.bestDistance-8){flight.bestDistance=distance;flight.stalled=0;}
    if(ship.fuel<=0 || flight.stalled>=rules.recoveryDelay || flight.gateElapsed>=rules.gateRecoveryDelay){
      if(!flight.recovering){
        flight.recovering=true;flight.assisted=true;
        if(!gate)flight.destination=target.id;
      }
    }
    ship.fault = s.phaseTime >= 5.8 && s.phaseTime < 7;
    ship.thrusting = !!input.thrust && ship.fuel > 0;
    ship.throttle = ship.thrusting ? (ship.fault ? .4 : 1) : 0;
    if(flight.recovering){
      // Reserve help steers gradually; gates still require the ship's real position.
      const vx=Math.max(-config.maxSideSpeed,Math.min(config.maxSideSpeed,(target.x-ship.x)*1.1));
      const targetY=gate?target.y:target.y+20;
      const vy=Math.max(-config.maxUpSpeed,Math.min(config.maxDownSpeed,(targetY-ship.y)*.8));
      const change=config.reserveAcceleration*dt;
      ship.vx+=Math.max(-change,Math.min(change,vx-ship.vx));
      ship.vy+=Math.max(-change,Math.min(change,vy-ship.vy));
    }else{
      ship.vx += side * config.steerAcceleration * dt;
      if (!side) ship.vx *= Math.exp(-dt * config.steeringDrag);
      ship.vx += s.opening.gust * rules.gustMultiplier * dt;
      ship.vy += (config.gravity - ship.throttle * config.thrustAcceleration) * dt;
    }
    ship.vx = Math.max(-config.maxSideSpeed, Math.min(config.maxSideSpeed, ship.vx));
    ship.vy = Math.max(-config.maxUpSpeed, Math.min(config.maxDownSpeed, ship.vy));
    ship.fuel = Math.max(0, ship.fuel - ((ship.thrusting ? config.fuelBurn : 0) + Math.abs(side)*config.steeringFuelBurn)*dt);
    s.landingAssist = flight.recovering;
    ship.x = Math.max(110, Math.min(2080, ship.x + ship.vx * dt));
    ship.y += ship.vy * dt;
    if (ship.y < 35) { ship.y = 35; ship.vy = Math.max(0, ship.vy); }
    if(gate){
      // A gentle course shelf keeps a missed beacon reachable, without passing it.
      const shelf=gate.y+gate.radius*config.courseShelf;
      if(ship.y>shelf){ship.y=shelf;ship.vy=Math.min(0,ship.vy);}
      if(Math.hypot(ship.x-gate.x,ship.y-gate.y)<=gate.radius){
        flight.gateIndex++;flight.gatesPassed++;flight.gateElapsed=0;
        flight.bestDistance=100000;flight.stalled=0;flight.recovering=false;
        const next=APPROACH_GATES[flight.gateIndex];
        s.objective=next?'Follow the next glowing beacon':'Choose either pad and ease down';
      }
    }else{
      const overPad=PADS.some(pad=>Math.abs(pad.x-ship.x)<pad.w/2);
      if(!overPad && ship.y>WORLD.groundY-config.finalShelf){
        ship.y=WORLD.groundY-config.finalShelf;ship.vy=Math.min(0,ship.vy);
      }
    }
    const landing=!gate && ship.y>=WORLD.groundY;
    const previousCue=s.opening.cueSerial;
    s.opening=updateOpening(s.opening,dt,{elapsed:flight.elapsed,gateIndex:flight.gateIndex,
      completed:landing,recovering:flight.recovering,fault:ship.fault,
      y:ship.y,vx:ship.vx,throttle:ship.throttle,steer:side});
    if(s.opening.cueSerial!==previousCue&&!landing){
      const cue=s.opening.cue;this.say(cue.speaker+': '+cue.text,cue.duration);
    }
    if(landing)this.touchdown();
  }

  touchdown() {
    const s = this.state, ship = s.ship;
    if(s.phase!=='descent'||s.flight.gatesPassed<APPROACH_GATES.length)return;
    ship.y = WORLD.groundY;
    ship.vx = ship.vy = 0;
    ship.landed = true;
    ship.fault = ship.thrusting = false;
    ship.throttle = 0;
    s.landingAssist = false;
    s.flight.completed = true;s.flight.recovering=false;
    recordStageResult(s,'descent');
    const pad = PADS.find(p => Math.abs(p.x - ship.x) < p.w / 2);
    s.landingPad = pad?.id || 'soil';
    const resources=s.mission.resources;
    if(s.landingPad==='backup'){resources.spareParts+=2;s.mission.flags.depotLanding=true;}
    else if(s.landingPad==='habitat'){resources.battery=100;s.mission.flags.habitatLanding=true;}
    else {resources.fuel=Math.max(0,resources.fuel-6);s.mission.flags.offPadLanding=true;}
    s.phase = 'surface'; s.phaseTime = 0;
    startStageAttempt(s,'surface');
    s.crewVisible = true;
    s.stageLabel=STAGE_LABELS.surface;
    s.player.x = ship.x >= 1250 ? 600 : 150;
    s.player.y = 400;
    s.player.grounded = true;
    s.player.jumpBuffer = 0;
    s.batteryItem.x = s.player.x+30;
    s.batteryItem.y = 400;
    s.camera.x=s.camera.y=0;
    s.objective = 'Carry the battery to the airlock';
    s.controls = 'W A S D / arrows move · E use';
    awardChapterDiscoveries(s,'landing');
    recordChapter(s.mission.narrative,'landing');
    const welcome=chapterStory('landing',s.mission);
    story(this,welcome.id,welcome.speaker,welcome.text,welcome.choices);
    this.saveCheckpoint('landing');
  }

  updatePlayer(dt, input) {
    const s=this.state,p=s.player;
    const dx=Number(!!input.right)-Number(!!input.left);
    const dy=Number(!!input.down)-Number(!!input.up);
    const length=Math.hypot(dx,dy)||1;
    const speed=p.carrying?128:150;
    p.vx=dx/length*speed; p.vy=dy/length*speed;
    if (dx) p.facing=dx;
    if (dx||dy) p.facingY=dy;
    p.grounded=true; p.jumpBuffer=0;
    const bounds=s.phase==='surface'?TOPDOWN.surfaceBounds:TOPDOWN.interiorBounds;
    const obstacles=s.phase==='surface'?TOPDOWN.surfaceObstacles:CAMPAIGN_PHASES.includes(s.phase)?[]:TOPDOWN.interiorObstacles;
    const radius=12;
    p.x+=p.vx*dt;
    for (const box of obstacles) {
      if (p.x+radius>box.x && p.x-radius<box.x+box.w &&
          p.y+radius>box.y && p.y-radius<box.y+box.h) {
        p.x=p.vx>0?box.x-radius:box.x+box.w+radius; p.vx=0;
      }
    }
    p.x=Math.max(bounds.left+radius,Math.min(bounds.right-radius,p.x));
    p.y+=p.vy*dt;
    for (const box of obstacles) {
      if (p.x+radius>box.x && p.x-radius<box.x+box.w &&
          p.y+radius>box.y && p.y-radius<box.y+box.h) {
        p.y=p.vy>0?box.y-radius:box.y+box.h+radius; p.vy=0;
      }
    }
    p.y=Math.max(bounds.top+radius,Math.min(bounds.bottom-radius,p.y));
    for (const [name,item] of [['battery',s.batteryItem],['spare',s.spareItem]]) {
      if (p.carrying===name) {
        item.x=p.x+(p.facingY?0:p.facing*20); item.y=p.y+(p.facingY||0)*16;
      }
    }
    this.updateDoors();
  }

  near(object, distance=65) {
    const p=this.state.player;
    return Math.hypot(p.x-object.x,p.y-object.y)<=distance;
  }

  updateDoors() {
    const s=this.state;
    if(s.paused || s.story)return false;
    if(s.phase==='surface' && s.tasks.batteryDelivered && this.near(OBJECTS.airlock)){
      recordStageResult(s,'surface');
      s.phase='interior';s.phaseTime=0;s.stageLabel=STAGE_LABELS.interior;
      Object.assign(s.player,{x:150,y:390,vx:0,vy:0,grounded:true,facing:1,facingY:0});
      s.objective='Find the replacement filter for the air unit';
      startStageAttempt(s,'interior');s.routeChallenge=null;
      story(this,'cabin','Jack · Engineer','Welcome inside! The air cleaner needs its replacement filter. Lights and air share one circuit. Which job needs power first?',[{id:'continue',label:'Let’s look around',detail:'The floor strips stay lit when you power the air cleaner.'}]);
      this.saveCheckpoint('interior');
      return true;
    }
    if(s.phase==='handover' && this.near(OBJECTS.exit)){
      enterChapter(this,'greenhouse');
      return true;
    }
    return false;
  }

  refreshPrompt() {
    const s = this.state, p = s.player;
    s.prompt = null;
    if(s.stationChallenge)return;
    if (!['surface','interior','handover'].includes(s.phase)) return;
    const show = (label, object, key = 'E') => {
      const offset = object === OBJECTS.airUnit ? 100 : 70;
      s.prompt = {key, label, x: object.x, y: object.y - offset};
    };
    if (s.phase === 'handover') {
      if (this.near(OBJECTS.exit)) show('Enter next room',OBJECTS.exit);
    } else if (s.phase === 'surface') {
      if (this.near(OBJECTS.socket) && !s.tasks.batteryDelivered) {
        show(p.carrying === 'battery' ? 'Connect battery' : 'Bring the battery', OBJECTS.socket);
      } else if (this.near(OBJECTS.airlock)) {
        show(s.tasks.batteryDelivered ? 'Enter habitat' : 'Airlock needs power', OBJECTS.airlock);
      } else if (!s.batteryItem.installed && !s.batteryItem.carried && this.near(s.batteryItem)) {
        show('Pick up battery', s.batteryItem);
      }
    } else {
      if (this.near(OBJECTS.airUnit)) {
        let label = 'Find the filter';
        if (p.carrying === 'spare') label = 'Fit the filter';
        else if (s.spareItem.installed && !s.tasks.airFixed) label = s.repairJob?'Repairing...':'Start repair';
        else if (s.tasks.airFixed) label = s.power === 'air' ? 'Air is returning' : 'Route power to air';
        show(label, OBJECTS.airUnit);
      } else if (this.near(OBJECTS.powerSwitch)) {
        show(s.power === 'lights' ? 'Power → AIR' : 'Power → LIGHTS', OBJECTS.powerSwitch);
      } else if (!s.spareItem.installed && !s.spareItem.carried && this.near(s.spareItem)) {
        show('Pick up filter', s.spareItem);
      }
    }
  }

  interact() {
    const s = this.state, p = s.player;
    if (s.paused || s.story || s.stationChallenge) return;
    if (this.updateDoors()) return;
    if (s.phase === 'surface') {
      if (!s.tasks.batteryDelivered && this.near(OBJECTS.socket) && p.carrying === 'battery') {
        this.beginStation('battery','cables',{title:'Bring the airlock back'});
      } else if (!s.batteryItem.installed && !s.batteryItem.carried && !p.carrying && this.near(s.batteryItem)) {
        p.carrying = 'battery'; s.batteryItem.carried = true;
        this.say('Follow the cable to the habitat.', 3);
      } else if (p.carrying === 'battery') this.dropItem('battery');
      else if (this.near(OBJECTS.airlock)) this.say('The battery opens this airlock.');
    } else if (s.phase === 'interior') {
      if (this.near(OBJECTS.airUnit) && p.carrying === 'spare') {
        p.carrying = null;
        Object.assign(s.spareItem, {x: OBJECTS.airUnit.x, y: OBJECTS.airUnit.y, carried: false, installed: true});
        s.objective = 'Align and latch the filter';
        this.say('Fit the three catches.');
        this.saveCheckpoint('spare fitted');
        this.beginStation('airfilter','filter',{title:'Give our home clean air'});
      } else if(this.near(OBJECTS.airUnit)&&s.spareItem.installed&&!s.tasks.airFixed){
        this.beginStation('airfilter','filter',{title:'Give our home clean air'});
      } else if (this.near(OBJECTS.powerSwitch)) {
        s.power = s.power === 'lights' ? 'air' : 'lights';
        s.tasks.powerRouted = s.power === 'air';
        this.say(s.power === 'air' ? 'Air power on. Floor lights guide the way.' : 'Walking lights on. Air power is off.', 4);
        this.saveCheckpoint('power');
      } else if (!s.spareItem.installed && !s.spareItem.carried && !p.carrying && this.near(s.spareItem)) {
        p.carrying = 'spare'; s.spareItem.carried = true; s.tasks.spareCollected = true;
        s.objective = 'Carry the filter to the air unit';
        this.say('Take the filter to the air unit.');
      } else if (p.carrying === 'spare') this.dropItem('spare');
    }
    this.refreshPrompt();
  }

  dropItem(name) {
    const s = this.state, p = s.player, item = name === 'battery' ? s.batteryItem : s.spareItem;
    item.carried = false; p.carrying = null;
    const bounds=s.phase==='surface'?TOPDOWN.surfaceBounds:TOPDOWN.interiorBounds;
    item.x=Math.max(bounds.left+15,Math.min(bounds.right-15,p.x+(p.facingY?0:p.facing*30)));
    item.y=Math.max(bounds.top+15,Math.min(bounds.bottom-15,p.y+(p.facingY||0)*30));
    const obstacles=s.phase==='surface'?TOPDOWN.surfaceObstacles:TOPDOWN.interiorObstacles;
    if (obstacles.some(b=>item.x>b.x-10 && item.x<b.x+b.w+10 && item.y>b.y-10 && item.y<b.y+b.h+10)) {
      item.x=p.x; item.y=p.y;
    }
    this.say('Set down safely.', 1.5);
  }

  updateAir(dt, input) {
    const s = this.state;
    if (s.power === 'air' && s.tasks.airFixed) {
      s.air = Math.min(100, s.air + 8 * dt);
      if (s.air >= 99.9) {
        recordStageResult(s,'interior');
        s.air=100; s.phase='handover'; s.phaseTime=0; s.endingTime=0;
        s.stageLabel=STAGE_LABELS.handover;
        s.crewVisible=true; s.objective='Meet the crew, then enter the next room'; s.prompt=null;
        recordChapter(s.mission.narrative,'handover');
        const briefing=chapterStory('handover',s.mission);
        story(this,briefing.id,briefing.speaker,briefing.text,briefing.choices);
        this.saveCheckpoint('handover');
      }
    } else if (s.tasks.airFixed) s.air = Math.max(26, s.air - 1.2 * dt);
  }

  // Only the Stage 5 adapter calls this after its own completion guard succeeds.
  finishLeak() {
    const s=this.state;
    if (s.phase!=='leak' || s.paused) return;
    enterChapter(this,'solar');
  }

  chooseStory(id){return chooseCampaign(this,id);}

  beginStation(task,kind,options={}){
    if(this.state.phase==='leak'&&(task==='leak-seal'||task==='leak-wrap'))return false;
    if(this.state.stationChallenge)return false;
    const seed=(this.state.mission.seed||0)+[...task+(options.choice||'')].reduce((sum,char)=>sum+char.charCodeAt(0),0);
    const model=kind==='relay'?createRelayCamera():createStationChallenge(kind,{...options,seed,difficulty:this.state.mission.settings.difficulty});
    this.state.stationChallenge={...model,task,choice:options.choice||''};
    this.state.prompt=null;this.state.repairJob=null;
    return true;
  }

  finishStation(task){
    const s=this.state;
    const stats=s.mission.stageStats[s.phase]||=( {mistakes:0,decisionMistakesAtStart:0} );
    stats.mistakes+=task.mistakes||0;
    if(task.task==='battery'&&!s.tasks.batteryDelivered&&s.player.carrying==='battery'){
      s.player.carrying=null;Object.assign(s.batteryItem,{x:OBJECTS.socket.x,y:OBJECTS.socket.y,carried:false,installed:true});
      s.tasks.batteryDelivered=true;s.objective='Enter the habitat';this.say('Jack: We have light. Come inside.');this.saveCheckpoint('battery');
    }else if(task.task==='airfilter'&&s.spareItem.installed&&!s.tasks.airFixed){
      s.tasks.airFixed=true;s.repairProgress=1;s.repairJob=null;
      s.objective=s.power==='air'?'Air is returning':'Route power to air';this.say('Jack: That hum means home.');this.saveCheckpoint('air unit fixed');
    }else finishCampaignStation(this,task.task,task.choice);
    this.refreshPrompt();
  }

  finishHomecoming(){
    const s=this.state;
    if(s.phase!=='homecoming'||!s.homecoming||!finishHomecomingCredits(s.homecoming))return false;
    s.phase='complete';s.endingTime=4;s.stageLabel=STAGE_LABELS.complete;s.prompt=null;s.story=null;
    s.paused=false;s.message='';s.messageTime=0;s.mission.flags.returnedToEarth=true;
    this.saveCheckpoint('mission complete');return true;
  }

}
