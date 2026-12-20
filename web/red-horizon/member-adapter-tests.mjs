import test from 'node:test';
import assert from 'node:assert/strict';
import { createGreenhouse, updateGreenhouse, actGreenhouse, retryGreenhouse } from './greenhouse.js';
import { createSolar, updateSolar, actSolar, retrySolar } from './solar.js';
import { solarConnectorPlan } from '../../tools/mission_qa_routes.mjs';

function tick(update, chapter, seconds, input = {}) {
  for (let i = 0; i < Math.ceil(seconds / .05); i++) update(chapter, .05, input);
}
function readySolar(resources = {}, flags = {}) {
  const chapter = createSolar(resources, flags);
  actSolar(chapter, 'clue:dust'); actSolar(chapter, 'clue:output');
  actSolar(chapter, 'diagnose');
  assert.equal(actSolar(chapter, 'start').ok, false, 'Shelter until the simulated gust all-clear');
  actSolar(chapter, 'all-clear'); actSolar(chapter, 'start');
  return chapter;
}

test('greenhouse reading is free, diagnosis needs evidence, held E scans once', () => {
  const c = createGreenhouse({ water: 50 });
  updateGreenhouse(c, .05, { right: true, interact: true, use: true });
  assert.equal(c.resources.battery, 100);
  assert.equal(actGreenhouse(c, 'diagnose').ok, false);
  actGreenhouse(c, 'begin');
  const before = c.resources.battery;
  tick(updateGreenhouse, c, .5, { interact: true, use: true });
  assert.ok(before - c.resources.battery < 2.2, 'held input cannot charge multiple scans');
  assert.equal(c.view.foundCount, 0, 'hidden damage stays hidden away from scanner');
});

test('greenhouse partial result can be accepted with no retry supplies', () => {
  const c = createGreenhouse({ water: 0, power: 0, spareParts: 0 });
  actGreenhouse(c, 'begin'); actGreenhouse(c, 'end-inspection'); actGreenhouse(c, 'finish');
  assert.equal(c.flags.greenhouseDamaged, true);
  assert.equal(retryGreenhouse(c).ok, false);
  assert.equal(actGreenhouse(c, 'accept').ok, true);
  assert.equal(c.complete, true);
  assert.equal(c.resources.water, 0);
});

test('greenhouse JSON restore preserves clues, resource spending and paid retries', () => {
  const c = createGreenhouse(); actGreenhouse(c, 'begin');
  tick(updateGreenhouse, c, 2.1, { left: true });
  updateGreenhouse(c, .05, { interact: true });
  assert.equal(c.view.foundCount, 1);
  actGreenhouse(c, 'end-inspection'); actGreenhouse(c, 'diagnose');
  actGreenhouse(c, 'repair:west-pane'); actGreenhouse(c, 'finish');
  const d = JSON.parse(JSON.stringify(c));
  const water = d.resources.water;
  assert.equal(retryGreenhouse(d).ok, true);
  assert.equal(d.resources.water, water - 3);
  assert.equal(d.view.repairedCount, 1);
  assert.equal(d.view.foundCount, 1);
  assert.equal(d.flags.stage04Retries, 1);
});

test('solar movement sweeps dust and connector repair needs physical plug reinsertion', () => {
  const c = readySolar();
  tick(updateSolar, c, .2, { right: true });
  assert.equal(c.view.cleaned, 1, 'Entering a panel clears dust immediately');
  tick(updateSolar, c, 1.6, { interact: true, use: true });
  assert.equal(c.view.cleaned, 1); assert.equal(c.brushing, false);
  updateSolar(c, .05, {});
  tick(updateSolar, c, .2, { right: true }); tick(updateSolar, c, .2, { up: true });
  updateSolar(c, .05, { interact: true, use: true });
  assert.equal(c.view.repair?.kind,'plug');
  const loose=structuredClone(c.view.repair),resources=structuredClone(c.resources),air=c.suitOxygen;
  tick(updateSolar,c,.5,{interact:true,use:true});
  assert.deepEqual(c.view.repair,loose,'Held E cannot grab or reinsert the loose plug');
  assert.deepEqual(c.resources,resources);assert.equal(c.suitOxygen,air,'Reading the isolated plug board freezes suit air');
  updateSolar(c,.05,{});
  for(const point of solarConnectorPlan(c.view.repair)){
    updateSolar(c,.05,{pointer:{x:point.x,y:point.y,pressed:true}});updateSolar(c,.05,{});
  }
  assert.equal(c.view.repairedCount,0,'Clicking the socket starts physical travel instead of instant repair');
  tick(updateSolar,c,2);
  assert.equal(c.view.repairedCount, 1); assert.equal(c.view.repair, null);
});

test('solar incoming flags survive; partial result preserves power shortage and costs', () => {
  const c = readySolar({ oxygen: 80, battery: 60 }, { greenhouseDamaged: true, tetherDamaged: true });
  assert.equal(c.resources.oxygen, 68);
  assert.equal(c.resources.battery, 58);
  assert.equal(c.view.tetherLength, 4);
  actSolar(c, 'return');
  assert.equal(c.flags.powerShortagePending, true);
  assert.equal(c.view.repairedCount, 0, 'Unrepaired hardware remains a partial outcome');
  assert.equal(c.flags.greenhouseDamaged, true);
  assert.equal(actSolar(c, 'accept').ok, true);
  assert.equal(c.complete, true);
});

test('solar JSON restore keeps tiles and retry costs, depleted supply allows kept outcome', () => {
  const c = readySolar({ oxygen: 100, battery: 80 });
  tick(updateSolar, c, .2, { right: true });
  assert.equal(c.view.cleaned, 1, 'Dust work needs movement only');
  actSolar(c, 'return'); tick(updateSolar, c, 1);
  const d = JSON.parse(JSON.stringify(c));
  assert.equal(retrySolar(d).ok, true);
  assert.equal(d.view.cleaned, 1);
  assert.equal(d.resources.oxygen, 68);
  const poor = createSolar({ oxygen: 0, battery: 0 });
  actSolar(poor, 'clue:dust'); actSolar(poor, 'clue:output'); actSolar(poor, 'diagnose'); actSolar(poor, 'all-clear');
  assert.equal(actSolar(poor, 'start').ok, false);
  assert.equal(actSolar(poor, 'accept').ok, true);
  assert.equal(poor.complete, true);
  assert.equal(poor.flags.powerShortagePending, true);
});
