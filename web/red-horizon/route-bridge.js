import {createRouteChallenge,updateRouteChallenge} from './route-challenge.js';

// Fictional cleanliness checkpoints. This is neither injury nor radiation dose.
export function advanceRouteChallenge(game,dt){
  const s=game.state;
  const phase=s.phase==='surface'?'surface':s.phase==='explore'&&['sampling','sealing','cleanup','report'].includes(s.chapter?.phase)?'explore':null;
  if(!phase){s.routeChallenge=null;return false;}
  if(s.paused||s.story)return false;
  if(s.routeChallenge?.phase!==phase)s.routeChallenge=createRouteChallenge(phase,s.mission.settings?.difficulty||'normal');
  updateRouteChallenge(s.routeChallenge,dt,s.player);
  if(!s.routeChallenge.resetRequested)return false;
  const resets={...s.mission.routeRestarts,[phase]:(s.mission.routeRestarts?.[phase]||0)+1};
  game.retry();
  game.state.mission.routeRestarts=resets;
  game.state.routeChallenge=createRouteChallenge(phase,game.state.mission.settings?.difficulty||'normal');
  game.say(phase==='surface'?'Dust on our boots. Back to the clean cargo route.':'Tracer reached the clean lane. Back to the sample checkpoint.',6,true);
  return true;
}
