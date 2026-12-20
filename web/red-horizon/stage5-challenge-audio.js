// Original game audio. These are interior machinery cues, not NASA recordings.
export const STAGE_VOLUME = 1.5;
export function stageAudioIntent(state,{started=false,muted=false}={}){
  const audible=!!started&&!muted&&!state.paused&&!state.setback&&state.phase!=='complete';
  const working=audible&&!state.activeDiscovery&&!state.repairOpen;
  return {audible,hiss:working&&!state.leakSealed?.015+.07*Math.max(0,Math.min(1,state.hissStrength||0)):0,
    heat:working&&state.task==='heat'&&state.heaterPower>0?(state.heaterPower===2?.026:.017):0};
}
export function createStageAudio(){
  let ctx=null,master=null,analyser=null,hissGain=null,heatGain=null,pan=null,samples=null;
  let previous=null,serial=0,lastSound='',heatActive=false,muted=false;
  const loops=[],voices=new Set();
  function start(){
    if(ctx){ctx.resume().catch(()=>{});return true;}
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return false;
    try{
      ctx=new Audio();master=ctx.createGain();master.gain.value=0;
      analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=0;samples=new Float32Array(analyser.fftSize);
      master.connect(analyser);analyser.connect(ctx.destination);
      const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*.4;
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=noise;source.loop=true;
      filter.type='bandpass';filter.frequency.value=1700;hissGain=ctx.createGain();hissGain.gain.value=0;
      pan=ctx.createStereoPanner();source.connect(filter);filter.connect(hissGain);hissGain.connect(pan);pan.connect(master);source.start();loops.push(source);
      heatGain=ctx.createGain();heatGain.gain.value=0;heatGain.connect(master);
      for(const hz of [110,220]){const motor=ctx.createOscillator();motor.type='sine';motor.frequency.value=hz;motor.connect(heatGain);motor.start();loops.push(motor);}
      ctx.resume().catch(()=>{});return true;
    }catch{dispose();return false;}
  }
  function tone(hz,end,when,duration,volume){
    const oscillator=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime+when;
    oscillator.type='sine';oscillator.frequency.setValueAtTime(hz,t);oscillator.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.015);gain.gain.exponentialRampToValueAtTime(.00001,t+duration);
    oscillator.connect(gain);gain.connect(master);voices.add(oscillator);
    oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();gain.disconnect();};oscillator.start(t);oscillator.stop(t+duration+.01);
  }
  function cue(name){
    if(name==='oxygen-batch'){tone(470,940,0,.3,.13);tone(780,1170,.09,.3,.09);tone(920,1380,.18,.23,.07);}
    else if(name==='heat-ready'){tone(392,392,0,.38,.09);tone(523,523,.12,.42,.09);tone(659,659,.25,.45,.075);}
    else if(name==='heater-trip'){tone(250,170,0,.2,.09);tone(210,150,.15,.22,.065);}
  }
  function update(state,options={}){
    const intent=stageAudioIntent(state,options);muted=!!options.muted;
    const next=Number.isFinite(state.audioSerial)?state.audioSerial:0;
    const changed=previous===state&&next>serial;
    previous=state;serial=next;
    if(!ctx){heatActive=false;return;}
    const t=ctx.currentTime;
    // Gate existing one-shots immediately when paused/muted; consume events silently.
    master.gain.setTargetAtTime(intent.audible?STAGE_VOLUME:0,t,.015);
    hissGain.gain.setTargetAtTime(intent.hiss,t,.04);heatGain.gain.setTargetAtTime(intent.heat,t,.04);
    pan.pan.setTargetAtTime(Math.max(-1,Math.min(1,options.pan||0)),t,.08);
    heatActive=intent.heat>0;
    if(changed){lastSound=state.lastSound||'';if(intent.audible)cue(lastSound);}
  }
  function status(){
    let level=0;
    if(analyser&&ctx.state==='running'){analyser.getFloatTimeDomainData(samples);for(const value of samples)level+=value*value;level=Math.sqrt(level/samples.length);}
    return {available:!!ctx,contextState:ctx?.state??'unavailable',muted,heatActive,lastSound,serial,level};
  }
  function dispose(){
    for(const node of [...loops,...voices]){try{node.stop();}catch{/* Already stopped. */}}
    loops.length=0;voices.clear();if(ctx)ctx.close().catch(()=>{});
    ctx=null;master=null;analyser=null;hissGain=null;heatGain=null;pan=null;heatActive=false;
  }
  return Object.freeze({start,update,status,dispose});
}
