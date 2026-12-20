// Fictional training-game effects, in world pixels and simulation seconds.
// Dust is a presentation amount, not atmospheric opacity or a measured Mars value.
export const OPENING_CONFIG = Object.freeze({
  maxDust:.6, litDust:.34, gustAcceleration:6,
  entryGustStart:1.2, entryGustEnd:4, crewLightDelay:3
});
const clamp = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));
const smooth = (from, to, dt, speed) => from + (to - from) * (1 - Math.exp(-dt * speed));

export function createOpening() {
  return {beat:'approach', beatTime:0, dustTime:0, dust:0, gust:0,
    beaconBoost:false, bank:0, enginePulse:0, landingFlare:0, tension:.2,
    cue:null, cueSerial:0, cueTime:0, seen:[]};
}

// Telemetry: elapsed, gateIndex, completed, recovering, fault, y, vx, throttle,
// steer (-1/0/1). No wall clock, DOM, audio, random values or input mutation.
export function updateOpening(previous, dt, telemetry = {}) {
  if(!Number.isFinite(dt) || dt<=0)return previous;
  const step=Math.min(dt,.05), t=telemetry, config=OPENING_CONFIG;
  const gate=t.gateIndex || 0, elapsed=t.elapsed || 0, landed=!!t.completed;
  const dustTime=previous.dustTime+(gate>=2 && !landed?step:0);
  const beaconBoost=previous.beaconBoost || dustTime>=config.crewLightDelay;
  const dustTarget=gate===2 && !landed?(beaconBoost?config.litDust:config.maxDust):0;
  const dust=smooth(previous.dust,dustTarget,step,1.7);
  const entry=elapsed>=config.entryGustStart && elapsed<config.entryGustEnd
    ?Math.sin((elapsed-config.entryGustStart)/(config.entryGustEnd-config.entryGustStart)*Math.PI)*config.gustAcceleration:0;
  const gust=landed?0:entry+dust*Math.sin(elapsed*1.65)*config.gustAcceleration;
  const beat=landed?'landed':t.fault?'booster':gate>=4?'final':gate>=3?'beacons':gate===2?'dust':'approach';
  const next={...previous, beat, beatTime:beat===previous.beat?previous.beatTime+step:0,
    dustTime, dust, gust, beaconBoost,
    bank:landed?0:smooth(previous.bank,clamp((t.steer || 0)*.55+(t.vx || 0)/82*.45,-1,1),step,8),
    enginePulse:landed?0:smooth(previous.enginePulse,t.recovering ? .72 : clamp(t.throttle || 0),step,14),
    landingFlare:landed?1:gate>=5?clamp(((t.y || 0)-460)/60):0,
    tension:landed?0:t.fault?.9:gate===2?.72:gate>=4?.55:.25,
    cueTime:Math.max(0,previous.cueTime-step)};
  if(next.cueTime===0)next.cue=null;
  const seen=id=>previous.seen.includes(id);
  const candidates=[
    {id:'touchdown',when:landed,speaker:'Jack · Engineer',text:'Welcome home. I’ll meet you by the airlock.'},
    {id:'booster-fault',when:!!t.fault,speaker:'Jack · Engineer',text:'Booster dip. Backup valve opening.',duration:2.2},
    {id:'reserve-help',when:!!t.recovering,speaker:'Jack · Engineer',text:'Reserve thrusters have us. Watch the bright beacon.'},
    {id:'approach',when:elapsed>=.25,speaker:'Emma · Commander',text:'Storm over home. Keep those beacons in sight.'},
    {id:'booster-restored',when:seen('booster-fault')&&!t.fault,speaker:'Jack · Engineer',text:'Full lift is back. Follow the gentle curve.'},
    {id:'dust-wall',when:gate>=2,speaker:'Chloe · Botanist',text:'Lost sight of you! Turning our landing lights up.'},
    {id:'beacons-boosted',when:beaconBoost,speaker:'Jack · Engineer',text:'Ground lights are bright. Follow their glow.'},
    {id:'through-dust',when:gate>=3,speaker:'Noah · Scientist',text:'Got you! Your battery cable is ready.'},
    {id:'final-turn',when:gate>=4,speaker:'Emma · Commander',text:'Everyone is waiting down there. Bring us home.'},
    {id:'pads-ready',when:gate>=5,speaker:'Jack · Engineer',text:'Both pads clear. Choose left or right.'},
    {id:'landing-flare',when:gate>=5&&(t.y || 0)>=485,speaker:'Emma · Commander',text:'Landing feet down. Nice and steady.'}
  ];
  const cue=candidates.find(candidate=>candidate.when&&!seen(candidate.id));
  // A new fault interrupts radio chatter. Other crew wait for a readable gap.
  if(cue && (!next.cue || cue.id==='booster-fault' || cue.id==='touchdown')){
    const {when,...message}=cue;
    next.cue={...message,duration:message.duration || 3};
    next.cueTime=next.cue.duration;next.cueSerial++;
    next.seen=[...previous.seen,cue.id];
  }
  return next;
}
