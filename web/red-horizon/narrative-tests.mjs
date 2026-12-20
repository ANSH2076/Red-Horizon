import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from './engine.js';
import { enterChapter, updateCampaign, ROOM_OBJECTS } from './campaign.js';
import { createGreenhouse, updateGreenhouse, actGreenhouse } from './greenhouse.js';
import { createSolar, actSolar } from './solar.js';
import { DONKI_SUMMARY } from './science.js';
import {solveStationInputs} from '../../tools/mission_qa_routes.mjs';

const DT = .05;
function chapterGame(phase, resources = {}, flags = {}) {
  const game = new Game();
  Object.assign(game.state.mission.resources, resources);
  Object.assign(game.state.mission.flags, flags);
  enterChapter(game, phase);
  assert.equal(game.chooseStory('begin'), true);
  return game;
}
function interact(game, station) {
  Object.assign(game.state.player, ROOM_OBJECTS[station]);
  updateCampaign(game, DT, { interact: true });
  if(game.state.stationChallenge)solveStationInputs(game,{dt:DT});
}
function choice(story, id) {
  assert.ok(story, `Missing story for ${id}`);
  assert.deepEqual(story.choices.filter(item => !item.disabled).map(item => item.id), [id]);
  assert.equal(story.choices.length, 1, 'A crew job has one next action');
  assert.doesNotMatch(story.text + ' ' + story.choices.map(item => item.label + ' ' + (item.detail || '')).join(' '), /\b\d+\s+(?:parts?|power|water|food|battery|base oxygen)\b/i);
}
function next(game, id) {
  choice(game.state.story, id);
  assert.equal(game.chooseStory(id), true);
  if(game.state.stationChallenge)solveStationInputs(game,{dt:DT});
  updateCampaign(game, DT);
}
function decision(game,id,wrong,correct){
  const event='narrative:'+id,before=structuredClone(game.state.mission.resources),text=game.state.story?.text;
  assert.equal(game.state.story?.id,event);
  assert.deepEqual(new Set(game.state.story.choices.map(choice=>choice.id)),new Set([wrong,correct]));
  assert.equal(game.chooseStory(wrong),true);assert.equal(game.state.story.id,event);assert.notEqual(game.state.story.text,text,'Evidence must explain why the first guess does not fit');
  assert.deepEqual(game.state.mission.resources,before,'An evidence question cannot charge for a wrong guess');
  assert.equal(game.chooseStory(correct),true);updateCampaign(game,DT);
}
function fly(chapter, target) {
  for (let i = 0; i < 1000; i++) {
    const dx = target.x - chapter.view.drone.x, dy = target.y - chapter.view.drone.y;
    if (Math.hypot(dx, dy) < 8) return;
    updateGreenhouse(chapter, DT, { left: dx < -3, right: dx > 3, up: dy < -3, down: dy > 3 });
  }
  assert.fail('Drone did not reach the clue');
}
function scan(chapter, target) {
  fly(chapter, target);
  updateGreenhouse(chapter, DT, {});
  updateGreenhouse(chapter, DT, { interact: true });
  updateGreenhouse(chapter, DT, {});
}
function singleAction(chapter, id) {
  choice({ text: chapter.message || '', choices: chapter.actions }, id);
}

test('greenhouse follows scanned evidence and one repair at a time with exact member effects', () => {
  const c = createGreenhouse({ water: 68, power: 70, spareParts: 8 });
  actGreenhouse(c, 'begin');
  for (const site of [{x:176,y:151},{x:824,y:176},{x:154,y:475},{x:825,y:509}]) scan(c, site);
  assert.equal(c.view.foundCount, 4);
  singleAction(c, 'diagnose'); actGreenhouse(c, 'diagnose');
  for (const id of ['north-seal', 'east-pane', 'west-pane', 'south-seal']) {
    singleAction(c, 'repair:' + id);
    assert.equal(actGreenhouse(c, 'repair:' + id).ok, true);
  }
  singleAction(c, 'finish'); actGreenhouse(c, 'finish');
  singleAction(c, 'accept'); actGreenhouse(c, 'accept');
  assert.equal(c.complete, true);
  assert.equal(c.flags.greenhouseDamaged, false);
  assert.deepEqual([c.resources.water, c.resources.power, c.resources.spareParts], [28, 44, 2]);
});

test('greenhouse keeps the viable discovered repair when an earlier clue lacks supplies', () => {
  const c = createGreenhouse({ water: 8, power: 5, spareParts: 1 });
  actGreenhouse(c, 'begin');
  scan(c, {x:824,y:176}); scan(c, {x:825,y:509});
  actGreenhouse(c, 'end-inspection');
  singleAction(c, 'diagnose'); actGreenhouse(c, 'diagnose');
  singleAction(c, 'repair:south-seal'); actGreenhouse(c, 'repair:south-seal');
  singleAction(c, 'finish'); actGreenhouse(c, 'finish');
  singleAction(c, 'accept'); actGreenhouse(c, 'accept');
  assert.equal(c.view.repairedCount, 1);
  assert.equal(c.flags.greenhouseDamaged, true);
  assert.deepEqual([c.resources.water, c.resources.power, c.resources.spareParts], [0, 0, 0]);
});

test('greenhouse empty battery and supplies retain a safe partial continuation', () => {
  const game = chapterGame('greenhouse', { water: 0, power: 0, spareParts: 0, battery: 0 });
  updateCampaign(game, DT);
  next(game, 'finish'); next(game, 'accept');
  assert.equal(game.state.phase, 'circuit');
  assert.equal(game.state.mission.flags.greenhouseDamaged, true);
  assert.equal(game.state.mission.resources.water, 0);
});

test('solar has one evidence sequence, keeps member departure costs and accepts the result', () => {
  const c = createSolar({ oxygen: 80, battery: 60 });
  for (const id of ['clue:dust', 'clue:output', 'diagnose','all-clear', 'start']) {
    singleAction(c, id); assert.equal(actSolar(c, id).ok, true);
  }
  assert.deepEqual([c.resources.oxygen, c.resources.battery], [68, 58]);
  actSolar(c, 'return');
  singleAction(c, 'accept'); actSolar(c, 'accept');
  assert.equal(c.complete, true);
  assert.equal(c.flags.powerShortagePending, true);
});

test('solar depleted supplies keep everyone inside and carry the shortage forward', () => {
  const game = chapterGame('solar', { oxygen: 0, battery: 0 });
  for (const id of ['clue:dust', 'clue:output', 'diagnose','all-clear', 'accept']) next(game, id);
  assert.equal(game.state.phase, 'radiation');
  assert.equal(game.state.mission.flags.powerShortagePending, true);
});

for (const [name, resources, repair, flag] of [
  ['normal', { power: 30, spareParts: 2 }, 'replace', 'inverterFixed'],
  ['depleted', { power: 0, spareParts: 0 }, 'bypass', 'inverterBypassed'],
]) test(`circuit ${name} story requires evidence and Earth confirmation before one repair`, () => {
  const game = chapterGame('circuit', resources);
  interact(game, 'right');
  assert.equal(game.state.story, null);
  for (const station of ['left', 'middle']) { interact(game, station); next(game, 'continue'); }
  interact(game, 'right');decision(game,'circuit-evidence','clean-glass','trace-inverter');next(game, 'confirm');
  interact(game, 'right'); assert.equal(game.state.story, null);
  for (let i = 0; i < 250; i++) updateCampaign(game, DT);
  interact(game, 'right');
  const before = structuredClone(game.state.mission.resources);
  next(game, repair);
  assert.equal(game.state.mission.flags[flag], true);
  assert.equal(game.state.chapter.fixed, true);
  assert.equal(game.state.mission.resources.spareParts, before.spareParts - (repair === 'replace' ? 1 : 0));
  assert.equal(game.state.mission.resources.power, repair === 'replace' ? before.power - 3 : 0);
  interact(game, 'exit'); assert.equal(game.state.phase, 'leak');
});

for (const [name, resources, crop, meal, flag] of [
  ['normal', { water: 40, power: 30, food: 20 }, 'plant', 'fresh', 'freshMeal'],
  ['dry', { water: 0, power: 0, food: 5 }, 'ration', 'packed', 'packedMeal'],
  ['empty', { water: 0, power: 0, food: 0 }, 'ration', 'share', 'sharedEmergencyMeal'],
]) test(`garden ${name} supplies support one shared dinner in a clear sequence`, () => {
  const game = chapterGame('garden', resources);
  interact(game, 'middle'); assert.equal(game.state.chapter.fed, false);
  assert.equal(game.state.story, null, 'Meal follows the grow-tray check');
  interact(game, 'right'); assert.equal(game.state.chapter.health, false, 'Health check follows dinner');
  interact(game, 'left');decision(game,'plant-comparison','bigger-is-better','matched-controls');next(game, crop);
  interact(game, 'right'); assert.equal(game.state.chapter.health, false);
  interact(game, 'middle'); next(game, meal);
  assert.equal(game.state.mission.flags[flag], true);
  interact(game, 'right');
  assert.equal(game.state.chapter.health, true);
  interact(game, 'exit'); assert.equal(game.state.phase, 'comms');
  for (const value of Object.values(game.state.mission.resources)) assert.ok(value >= 0);
});

test('greenhouse condition still changes the harvest and dinner visibly uses supplies', () => {
  for (const [damaged, expectedFood] of [[false, 30], [true, 19]]) {
    const game = chapterGame('garden', { food: 20, water: 40, power: 30, crewHealth: 80 }, { greenhouseDamaged: damaged });
    interact(game, 'left');decision(game,'plant-comparison','bigger-is-better','matched-controls');next(game, 'plant');
    interact(game, 'middle'); next(game, 'fresh');
    assert.deepEqual([game.state.mission.resources.food, game.state.mission.resources.water, game.state.mission.resources.power, game.state.mission.resources.crewHealth], [expectedFood, 32, 26, 86]);
  }
});

test('reports put crew status before archived science and retain the correctable NASA quiz', () => {
  const game = chapterGame('comms');
  interact(game, 'right'); assert.equal(game.state.story, null);
  interact(game, 'left');assert.equal(game.state.chapter.tuned,true,'The physical relay camera must lock before a report');
  interact(game, 'middle'); interact(game, 'right');
  choice(game.state.story, 'crew');
  assert.equal(game.chooseStory('science'), false, 'Report order is a crew plan');
  assert.equal(game.chooseStory('crew'), true);
  assert.equal(game.state.chapter.packet, 'crew');
  assert.ok(game.state.story.choices.length > 1, 'The science question remains a thinking challenge');
  const wrong = DONKI_SUMMARY.records.find(record => record.id !== DONKI_SUMMARY.topRecordId);
  game.chooseStory(wrong.id);
  assert.equal(game.state.chapter.sent, false);
  assert.equal(game.state.story.id, 'comms:archive');
  game.chooseStory(DONKI_SUMMARY.topRecordId);
  assert.equal(game.state.chapter.sent, true);
  assert.equal(game.state.mission.flags.donkiArchiveRead, true);
  assert.equal(game.state.mission.log.at(-1).recordId, DONKI_SUMMARY.topRecordId);
  for (let i = 0; i < 310; i++) updateCampaign(game, DT);
  assert.equal(game.state.mission.flags.reportReceived, true);
  interact(game, 'exit'); assert.equal(game.state.phase, 'explore');
});

test('reading and pause freeze story state, supplies and delayed replies', () => {
  const game = chapterGame('circuit');
  interact(game, 'left');
  let before = JSON.stringify(game.state);
  updateCampaign(game, 20, { interact: true });
  assert.equal(JSON.stringify(game.state), before);
  game.chooseStory('continue');
  game.state.chapter.sent = true; game.state.paused = true;
  before = JSON.stringify(game.state);
  updateCampaign(game, 20);
  assert.equal(JSON.stringify(game.state), before);
});
