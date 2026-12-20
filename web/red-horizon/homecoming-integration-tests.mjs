import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from './engine.js';
import {enterChapter} from './campaign.js';

test('Earth orbit starts a playable recovery instead of skipping straight to the results',()=>{
 const game=new Game({seed:7});enterChapter(game,'return');game.state.story=null;
 Object.assign(game.state.chapter,{phase:'arrived',complete:true});game.state.chapter.flags.returnedToEarth=true;
 game.update(.016,{});
 assert.equal(game.state.phase,'homecoming');assert.equal(game.state.homecoming.phase,'reentry');
 assert.equal(game.state.mission.flags.returnedToEarth,false);
 assert.equal(game.state.mission.flags.earthOrbitReached,true);
});
test('results cannot bypass the visible recovery, lab or credits',()=>{
 const game=new Game({seed:7});
 assert.equal(game.finishHomecoming(),false);
});
