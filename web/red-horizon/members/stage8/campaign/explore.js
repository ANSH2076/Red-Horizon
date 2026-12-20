import config from '../data/stage08.json' with { type: 'json' };
export { drawExplore } from './explore-draw.js';

export const EXPLORE_OBJECTS = Object.freeze(Object.fromEntries(
  Object.entries(config.objects).map(([key, value]) => [key, Object.freeze({ ...value })]),
));
// Original fictional survey geometry, in canvas pixels. No agency map or rate.
export const SURVEY_CONFIG = Object.freeze({speed:180,scanRadius:36,
  bounds:Object.freeze({left:60,right:900,top:135,bottom:480}),
  base:Object.freeze({x:150,y:400}),
  landmarks:Object.freeze({
    short:Object.freeze([{x:260,y:200},{x:490,y:315},{x:755,y:225}].map(Object.freeze)),
    long:Object.freeze([{x:220,y:185},{x:445,y:250},{x:765,y:165},{x:825,y:405},{x:490,y:445}].map(Object.freeze))
  })
});

const validPoint = point => point && Number.isFinite(point.x) && Number.isFinite(point.y);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const activeTargets = state => state.targets.filter(target => target.active);
const idleResult = () => ({ handled: false, action: null });

export function createExploreState(resources = {}, flags = {}) {
  for (const [key, value] of Object.entries(resources ?? {})) {
    if (!Number.isFinite(value) || value < 0) throw new TypeError(`Invalid resource: ${key}`);
  }
  return {
    resources: { ...config.initialResources, ...resources },
    flags: {
      ...structuredClone(flags ?? {}), sampleCollected: false, sampleSealed: false, contaminationCleaned: false,
      explorationComplete: false, exploreLongRoute: false, exploreManualRechargeUsed: false,
    },
    paused: false, time: 0, prompt: null,
    message: 'Mission 8: choose a drone survey, seal a Martian dust sample, then clear our Earth-origin tracer.',
    messageTime: config.messageSeconds,
    checkpoint: 'exploration-start', complete: false, phase: 'planning',
    route: null, surveyProgress: 0, sealProgress: 0,
    drone:{...SURVEY_CONFIG.base,target:null},landmarks:[],needsDroneControls:false,
    surveyBatterySpent:0,surveyHeld:false,scanFeedback:null,
    targets: [], shots: [], process: null, targetId: 'shortRoute',
  };
}

function say(state, message) {
  state.message = message;
  state.messageTime = config.messageSeconds;
}

function choices(state) {
  if (state.process) return [];
  const keys = ['facts'];
  if (state.resources.battery < config.charge.batteryCapacity) keys.push('charge');
  if (state.phase === 'planning') keys.push('shortRoute', 'longRoute');
  if (state.phase === 'sampling') keys.push('sample');
  if (state.phase === 'cleanup') keys.push('cleanup');
  if (state.phase === 'report') keys.push('exit');
  return keys;
}

function nearestObject(state, player) {
  if (!validPoint(player)) return null;
  return choices(state)
    .filter(key => distance(player, EXPLORE_OBJECTS[key]) <= config.interactionRadius)
    .sort((a, b) => distance(player, EXPLORE_OBJECTS[a]) - distance(player, EXPLORE_OBJECTS[b]))[0] ?? null;
}

function refreshCue(state, player) {
  if(state.phase==='surveying'){
    state.needsDroneControls=true;state.targetId=null;
    const point=state.landmarks.find(p=>!p.scanned&&distance(state.drone,p)<=SURVEY_CONFIG.scanRadius);
    const atBase=distance(state.drone,SURVEY_CONFIG.base)<=SURVEY_CONFIG.scanRadius;
    state.prompt={key:'E',label:state.process?'Charging drone':point?'Scan landmark':atBase&&state.resources.battery<config.routes[state.route].batteryCost-state.surveyBatterySpent?'Recharge drone':'Fly to a marked landmark',x:state.drone.x,y:state.drone.y-55};
    return;
  }
  state.needsDroneControls=false;
  const key = nearestObject(state, player);
  const route = key === 'shortRoute' ? config.routes.short : key === 'longRoute' ? config.routes.long : null;
  const label = route ? `${route.label}: ${SURVEY_CONFIG.landmarks[key==='shortRoute'?'short':'long'].length} scan points`
    : key ? EXPLORE_OBJECTS[key].label : '';
  state.prompt = key ? { key: 'E', label,
    x: EXPLORE_OBJECTS[key].x, y: EXPLORE_OBJECTS[key].y } : null;
  if (state.process) state.targetId = state.process.kind === 'charge' ? 'charge'
    : state.process.kind === 'survey' ? `${state.route}Route` : 'sample';
  else if (state.phase === 'planning') state.targetId = state.resources.battery < config.routes.short.batteryCost ? 'charge' : 'shortRoute';
  else state.targetId = { sampling: 'sample', cleanup: 'cleanup', report: 'exit', complete: 'exit' }[state.phase] ?? 'shortRoute';
}

function clearTarget(state, target) {
  if (!target?.active) return;
  target.active = false;
  say(state, 'Earth-origin tracer cleared. The sealed Martian dust stays safe.');
  if (activeTargets(state).length === 0 && !state.flags.contaminationCleaned) {
    state.flags.contaminationCleaned = true;
    state.resources.scienceScore += config.cleanup.scienceReward;
    state.phase = 'report';
    state.checkpoint = 'tracer-cleaned';
    say(state, 'Tracer cleared! Take the sealed Martian dust sample to the report beacon.');
  }
}

function finishProcess(state, process) {
  state.process = null;
  if (process.kind === 'charge') {
    state.resources.battery = Math.max(state.resources.battery, config.charge.batteryCapacity);
    say(state, 'Drone battery ready. Choose a route when you are ready.');
  } else if (process.kind === 'seal') {
    state.sealProgress = 1;
    state.flags.sampleSealed = true;
    state.phase = 'cleanup';
    state.targets = config.cleanup.targets.map(target => ({ ...target, radius: config.cleanup.radius, active: true }));
    state.checkpoint = 'sample-sealed';
    say(state, 'Sample sealed. Our equipment spilled pretend purple Earth-origin tracer! Click each dot, or use E at the vacuum.');
  }
}

function startCharge(state){
  const powered=state.resources.power>=config.charge.powerCost;
  if(powered)state.resources.power-=config.charge.powerCost;
  else state.flags.exploreManualRechargeUsed=true;
  state.process={kind:'charge',progress:0,duration:powered?config.charge.poweredDuration:config.charge.manualDuration};
  state.drone.target=null;
  say(state,powered?'Recharging the drone from base power.':'Base power is low. The crew hand-cranks the charger. Your survey notes stay safe.');
}
function scanLandmark(state){
  const point=state.landmarks.find(p=>!p.scanned&&distance(state.drone,p)<=SURVEY_CONFIG.scanRadius);
  if(!point)return;
  const count=state.landmarks.filter(p=>p.scanned).length+1;
  const spent=count*config.routes[state.route].batteryCost/state.landmarks.length;
  const cost=spent-state.surveyBatterySpent;
  if(state.resources.battery+1e-8<cost){say(state,'Return to the recharge pad. The crew can recharge without base power.');return;}
  state.resources.battery=Math.max(0,state.resources.battery-cost);
  state.surveyBatterySpent=spent;point.scanned=true;point.scannedAt=state.time;
  state.scanFeedback={pointId:point.id,x:point.x,y:point.y,droneX:state.drone.x,droneY:state.drone.y,startedAt:state.time};
  state.surveyProgress=count/state.landmarks.length;state.checkpoint='survey-scan-'+count;
  say(state,`Landmark ${count} of ${state.landmarks.length} recorded. Fly to the next marker.`);
  if(count===state.landmarks.length){
    state.phase='sampling';state.needsDroneControls=false;state.drone.target=null;
    state.resources.scienceScore+=config.routes[state.route].scienceReward;
    state.checkpoint='survey-complete';
    say(state,'Survey complete. Return to the sample station and protect the dust sample.');
  }
}
function updateSurvey(state,step,input){
  const drone=state.drone,bounds=SURVEY_CONFIG.bounds;
  const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up);
  const pointer=input.pointer?.pressed?input.pointer:input.shoot?input.aim:null;
  if(validPoint(pointer))drone.target={x:Math.max(bounds.left,Math.min(bounds.right,pointer.x)),y:Math.max(bounds.top,Math.min(bounds.bottom,pointer.y))};
  if(dx||dy){
    drone.target=null;const length=Math.hypot(dx,dy);
    drone.x+=dx/length*SURVEY_CONFIG.speed*step;drone.y+=dy/length*SURVEY_CONFIG.speed*step;
  }else if(drone.target){
    const length=distance(drone,drone.target),travel=Math.min(length,SURVEY_CONFIG.speed*step);
    if(length){drone.x+=(drone.target.x-drone.x)/length*travel;drone.y+=(drone.target.y-drone.y)/length*travel;}
    if(length<=SURVEY_CONFIG.speed*step){drone.target=null;scanLandmark(state);}
  }
  drone.x=Math.max(bounds.left,Math.min(bounds.right,drone.x));drone.y=Math.max(bounds.top,Math.min(bounds.bottom,drone.y));
  const pressed=!!input.interact&&!state.surveyHeld;
  state.surveyHeld=!!(input.interact||input.use);
  if(pressed&&state.phase==='surveying'){
    if(distance(drone,SURVEY_CONFIG.base)<=SURVEY_CONFIG.scanRadius&&state.resources.battery<config.routes[state.route].batteryCost-state.surveyBatterySpent)startCharge(state);
    else scanLandmark(state);
  }
}

export function updateExplore(state, dt, input = {}, player) {
  if (state.paused || state.complete || !Number.isFinite(dt) || dt <= 0) return state;
  const step = Math.min(dt, config.maxFrameSeconds);
  state.time += step;
  state.messageTime = Math.max(0, state.messageTime - step);
  state.shots = state.shots.map(shot => ({ ...shot, life: shot.life - step })).filter(shot => shot.life > 0);
  if (state.process) {
    const process = state.process;
    process.progress = Math.min(1, process.progress + step / process.duration);
    // Snap floating-point roundoff at the end of a timed process.
    if (process.progress > 1 - Number.EPSILON * process.duration) process.progress = 1;
    if (process.kind === 'seal') state.sealProgress = process.progress;
    if (process.progress >= 1) finishProcess(state, process);
  }
  if(state.phase==='surveying'&&!state.process)updateSurvey(state,step,input);
  if (state.phase === 'cleanup') {
    const arena = config.cleanup.arena;
    for (const target of activeTargets(state)) {
      for (const [axis, velocity, lower, upper] of [
        ['x', 'vx', arena.left, arena.right], ['y', 'vy', arena.top, arena.bottom],
      ]) {
        target[axis] += target[velocity] * step;
        if (target[axis] < lower + target.radius || target[axis] > upper - target.radius) {
          target[axis] = Math.max(lower + target.radius, Math.min(upper - target.radius, target[axis]));
          target[velocity] *= -1;
        }
      }
    }
    const aim = input?.aim ?? { x: input?.targetX, y: input?.targetY };
    if (input?.shoot && validPoint(aim)) {
      state.shots.push({ x: aim.x, y: aim.y, life: config.cleanup.shotLife });
      const target = activeTargets(state).filter(item => distance(item, aim) <= item.radius)
        .sort((a, b) => distance(a, aim) - distance(b, aim))[0];
      clearTarget(state, target);
    }
  }
  refreshCue(state, player);
  return state;
}

export function interactExplore(state, player) {
  if (state.paused || state.complete || state.phase==='surveying' || !validPoint(player)) return idleResult();
  const action = nearestObject(state, player);
  if (!action) return idleResult();
  if (action === 'facts') {
    say(state, config.science.paragraphs.join(' '));
  } else if (action === 'charge') {
    startCharge(state);
  } else if (action === 'shortRoute' || action === 'longRoute') {
    const route = action === 'shortRoute' ? 'short' : 'long';
    if (state.resources.battery < config.routes[route].batteryCost) {
      say(state, `This route needs ${config.routes[route].batteryCost} battery units. Visit the charger; a hand crank works without base power.`);
      state.targetId = 'charge';
      return { handled: true, action };
    }
    state.route = route;
    state.flags.exploreLongRoute = route === 'long';
    state.phase = 'surveying';
    state.process=null;state.drone={...SURVEY_CONFIG.base,target:null};
    state.landmarks=SURVEY_CONFIG.landmarks[route].map((p,i)=>({...p,id:route+'-'+(i+1),scanned:false}));
    state.surveyBatterySpent=0;state.surveyProgress=0;state.surveyHeld=true;state.needsDroneControls=true;state.scanFeedback=null;
    say(state,'Pilot the drone with WASD or arrows. Press E at each marker, or click a marker to fly there and scan.');
  } else if (action === 'sample') {
    state.flags.sampleCollected = true;
    state.phase = 'sealing';
    state.process = { kind: 'seal', progress: 0, duration: config.sample.duration };
    say(state, 'Martian dust collected. The sample container is sealing automatically.');
  } else if (action === 'cleanup') {
    clearTarget(state, activeTargets(state).sort((a, b) => distance(a, player) - distance(b, player))[0]);
  } else if (action === 'exit') {
    state.flags.explorationComplete = true;
    state.phase = 'complete';
    state.complete = true;
    state.checkpoint = 'exploration-complete';
    state.prompt = null;
    state.targetId = 'exit';
    say(state, 'Exploration complete! A sealed Martian sample and a clean work area are ready for the base lab.');
    return { handled: true, action };
  }
  refreshCue(state, player);
  return { handled: true, action };
}
