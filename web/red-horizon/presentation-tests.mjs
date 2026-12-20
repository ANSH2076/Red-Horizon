import test from 'node:test';
import assert from 'node:assert/strict';
import {presentationProfile} from './presentation.js';
import {CREW_ROSTER} from './crew.js';

test('opening artwork clamps fictional effects and respects reduced motion',()=>{
  const state={phase:'descent',opening:{dust:4,bank:-2,enginePulse:5,landingFlare:2,beaconBoost:true,beat:'booster'}};
  const before=JSON.stringify(state),normal=presentationProfile(state),quiet=presentationProfile(state,true);
  assert.equal(normal.dust,.6);assert.equal(normal.bank,-.035);assert.equal(normal.enginePulse,1);
  assert.equal(normal.landingFlare,1);assert.equal(normal.warning,true);assert.equal(normal.beaconBoost,true);
  assert.equal(quiet.bank,0);assert.equal(quiet.enginePulse,.5);
  assert.equal(quiet.dust,normal.dust);assert.equal(quiet.warning,true);
  assert.equal(JSON.stringify(state),before);
});

test('inside work keeps clean air while exterior scenes retain restrained dust',()=>{
  assert.equal(presentationProfile({phase:'interior'}).dust,0);
  assert.ok(presentationProfile({phase:'surface'}).dust<.1);
  assert.equal(presentationProfile({phase:'solar'}).dust,.16);
  assert.equal(presentationProfile({phase:'dinner'}).warm,true);
  assert.equal(presentationProfile({phase:'interior',tasks:{airFixed:true}}).repaired,true);
  assert.equal(presentationProfile({phase:'return',chapter:{phase:'cruise'}}).dust,0);
  assert.equal(presentationProfile({phase:'return',chapter:{phase:'preflight'}}).outside,true);
});

test('crew retain one consistent distinct identity for yard and portrait',()=>{
  assert.deepEqual(CREW_ROSTER.map(p=>p.id),['leo','mira','nia','ari']);
  for(const key of ['suit','accent','skin','hair'])for(const crew of CREW_ROSTER)assert.match(crew[key],/^#[0-9a-f]{6}$/);
  assert.equal(new Set(CREW_ROSTER.map(p=>p.accent)).size,4);
  assert.equal(new Set(CREW_ROSTER.map(p=>p.surface.x+','+p.surface.y)).size,4);
});
