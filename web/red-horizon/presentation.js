// Original visual treatment. These values describe artwork, never measured weather.
const clamp=(value,low,high)=>Math.max(low,Math.min(high,Number(value)||0));
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};

export function presentationProfile(state,reducedMotion=false) {
  const phase=state.phase,opening=state.opening||{};
  const outside=['title','descent','surface','solar','ice','explore'].includes(phase)
    || phase==='return' && state.chapter?.phase==='preflight';
  const dust=phase==='descent'?clamp(opening.dust,0,.6):phase==='solar' ? .16 : outside ? .055 : 0;
  return {
    outside,dust,reducedMotion,
    bank:reducedMotion?0:clamp(opening.bank,-1,1)*.035,
    enginePulse:reducedMotion ? .5 : clamp(opening.enginePulse,0,1),
    landingFlare:clamp(opening.landingFlare,0,1),
    beaconBoost:Boolean(opening.beaconBoost),
    warning:phase==='descent' && (opening.beat==='booster'||Boolean(state.ship?.fault)),
    warm:outside||['dinner','reports','complete'].includes(phase),
    repaired:Boolean(state.tasks?.airFixed)
  };
}

export function drawSceneAtmosphere(c,state,time=0,reducedMotion=false) {
  if(state.phase==='radiation'||state.phase==='ice'&&state.chapter?.drillOpen)return;
  const mood=presentationProfile(state,reducedMotion),t=reducedMotion?0:time;
  c.save();
  // Edge light is deliberately weak; actors and text keep their contrast.
  const light=c.createRadialGradient(mood.warm?850:790,100,10,780,190,620);
  light.addColorStop(0,mood.warm?'#f4ba7e12':'#a5e1d20e');
  light.addColorStop(1,'#00000000');c.fillStyle=light;c.fillRect(0,0,960,540);
  if(mood.outside && state.phase!=='title') {
    const haze=c.createLinearGradient(0,210,0,540);
    haze.addColorStop(0,'#e9b99500');haze.addColorStop(.5,`rgba(226,169,130,${mood.dust*.14})`);
    haze.addColorStop(1,`rgba(161,105,91,${mood.dust*.22})`);
    c.fillStyle=haze;c.fillRect(0,210,960,330);
    // Two sparse wind layers give depth while leaving the active beacon clear.
    for(let layer=0;layer<2;layer++)for(let i=0;i<14;i++) {
      const speed=layer?19:8;
      const x=(noise(i+layer*97)*1160+t*speed)%1160-100;
      const y=180+noise(i+120+layer*37)*350;
      c.strokeStyle=`rgba(244,209,168,${(.035+mood.dust*.13)*(layer?.7:1)})`;
      c.lineWidth=layer?1.6:1;c.beginPath();c.moveTo(x,y);
      c.lineTo(x+9+noise(i+31)*31,y-1.5);c.stroke();
    }
  }
  c.restore();
}
