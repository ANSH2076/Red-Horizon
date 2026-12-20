import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,OBJECTS} from './engine.js';
import {enterChapter,ROOM_OBJECTS} from './campaign.js';

test('fitting and waiting cannot fasten an air filter without physical work',()=>{
 const g=new Game();const s=g.state;s.phase='interior';s.spareItem.installed=true;Object.assign(s.player,OBJECTS.airUnit);
 g.update(.05,{interact:true});for(let i=0;i<160;i++)g.update(.05,{});
 assert.equal(s.tasks.airFixed,false);
 assert.equal(s.stationChallenge?.kind,'filter');
});
test('battery use opens a cable task without installing or spending its payload',()=>{
 const g=new Game();const s=g.state;s.phase='surface';Object.assign(s.player,OBJECTS.socket,{carrying:'battery'});s.batteryItem.carried=true;
 g.update(.05,{interact:true});
 assert.equal(s.tasks.batteryDelivered,false);assert.equal(s.player.carrying,'battery');assert.equal(s.stationChallenge?.kind,'cables');
});
test('knowing the dish clue cannot align the relay with one press',()=>{
 const g=new Game();enterChapter(g,'comms');g.chooseStory('begin');const s=g.state;s.chapter.camera=true;Object.assign(s.player,ROOM_OBJECTS.middle);
 g.update(.05,{interact:true});assert.equal(s.chapter.tuned,false);assert.equal(s.stationChallenge?.kind,'relay');
});
