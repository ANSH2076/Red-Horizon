import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from './engine.js';
import {enterChapter,ROOM_OBJECTS} from './campaign.js';
import {createRelayCamera,updateRelayCamera} from './relay-camera.js';

test('camera is a real close-up: the servo moves toward the visible relay before the link locks',()=>{
 const game=new Game({seed:7});enterChapter(game,'comms');game.state.story=null;Object.assign(game.state.player,ROOM_OBJECTS.left);
 game.update(.016,{interact:true});const c=game.state.stationChallenge;
 assert.equal(c.kind,'relay');assert.equal(game.state.chapter.tuned,false);
 game.update(.016,{pointer:{...c.target,pressed:true}});
 assert.ok(c.cursor.x<400,'The pointing motor cannot teleport to a click');
 for(let i=0;i<160;i++)game.update(.016,{});
 assert.equal(game.state.stationChallenge,null);assert.equal(game.state.chapter.tuned,true);
});
test('idle time, malformed input and pause cannot create an aligned link',()=>{
 const c=createRelayCamera();for(let i=0;i<1000;i++)updateRelayCamera(c,.05,{pointer:{x:NaN,y:Infinity,pressed:true}});
 assert.equal(c.completed,false);c.paused=true;const snapshot=JSON.stringify(c);updateRelayCamera(c,.05,{right:true});assert.equal(JSON.stringify(c),snapshot);
});
