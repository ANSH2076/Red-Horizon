/// Expanded mission checks run against the real native mission model.
function rh_drill_conservation_tests(){
    var _d=pocket_create({power:32});_d.pockets=[{id:"finite-a",capacity:3,remaining:3,connected:true,known:true},{id:"finite-b",capacity:4,remaining:4,connected:true,known:true}];
    repeat(1200)pocket_update(_d,1/60,{});
    show_debug_message("FINITE POCKET CHECK: collected="+string_format(_d.collected,0,12)+" remaining="+string_format(_d.pockets[0].remaining+_d.pockets[1].remaining,0,12)+" power="+string_format(_d.power,0,12)+" status="+_d.status);
    rh_expect(abs(_d.collected-7)*1000000000<1 && _d.status=="ready","finite seven-unit pockets reach the exact goal at sixty Hertz without quantization loss");
    _d=pocket_create({power:7});_d.pockets=[{id:"finite-a",capacity:4,remaining:4,connected:true,known:true},{id:"finite-b",capacity:4.5,remaining:4.5,connected:true,known:true}];repeat(1200)pocket_update(_d,1/60,{});
    rh_expect(abs(_d.collected-7)*1000000000<1 && abs(_d.power)*1000000000<1 && abs(_d.pockets[0].remaining+_d.pockets[1].remaining-1.5)*1000000000<1,"drilling conserves finite pocket stock and power at the exact seven-unit budget");
    show_debug_message("DRILL CONSERVATION TEST PASS: finite stock and exact power at60Hz");
}
function rh_controls_tests(){
    var _s=rh_new(),_none=rh_input();
    rh_expect(variable_struct_exists(_s.mission,"settings") && variable_struct_exists(_s.mission,"seed"),"native new mission stores difficulty and a terrain seed");
    rh_expect(_s.mission.settings.difficulty=="normal" && _s.mission.resources.power==70 && _s.mission.resources.battery==90,"native Normal preserves the approved default balance");
    var _hard=rh_new({difficulty:"hard",seed:123}),_extreme=rh_new({difficulty:"extreme",seed:123});
    rh_expect(_hard.mission.resources.power==56 && _extreme.mission.resources.power==42 && _hard.mission.seed==123,"native harder profiles change actual entry supplies and honor explicit seeds");
    rh_expect(rh_chapter_seed(7,"ice")==2067782935 && rh_chapter_seed(0,"ice")==3771282882 && rh_mission_seed(-1.9)==4294967295,"native seed normalization and chapter hashing match public golden vectors");
    rh_expect(abs(rh_flight_gate(_hard,0).radius-52)<.0001 && abs(rh_flight_gate(_extreme,0).radius-40.3)<.0001,"native harder profiles change actual beacon tolerance");
    _s=rh_new({difficulty:"normal",seed:17});rh_start(_s);rh_choose_story(_s,"begin");_s.flight.gateIndex=5;_s.flight.gatesPassed=5;_s.ship.x=1850;rh_land(_s,1850);rh_test_continue(_s);
    _s.player.x=800;_s.player.y=265;rh_frames(_s,1,_none);rh_expect(_s.phase=="surface","automatic airlock stays locked before battery delivery");
    _s.tasks.batteryDelivered=true;rh_frames(_s,1,_none);rh_expect(_s.phase=="interior" && !is_undefined(_s.story),"powered airlock opens by walking to it without redundant E");
    _s.phase="handover";_s.player.x=850;_s.player.y=430;_s.chapterRequested=false;rh_frames(_s,1,_none);rh_expect(!_s.chapterRequested,"reading a crew card blocks automatic handover");rh_test_continue(_s);rh_frames(_s,1,_none);rh_expect(_s.chapterRequested,"completed cabin handover opens at the door without redundant E");
    _s=rh_new({difficulty:"hard",seed:123});rh_start(_s);rh_choose_story(_s,"begin");rh_frames(_s,30,_none);_s=rh_retry(_s);
    rh_expect(_s.mission.settings.difficulty=="hard" && _s.mission.seed==123 && _s.ship.fuel==100,"native descent retry retains chosen difficulty and seed");
    _s=rh_new({difficulty:"normal",seed:7});rh_campaign_enter(_s,"ice");var _drill=_s.chapter.driller;
    show_debug_message("TERRAIN GOLDEN CHECK: "+json_stringify({terrain:_drill.terrain,pockets:_drill.pockets,rocks:_drill.rocks}));
    rh_expect(_drill.terrain.seed==2067782935 && _drill.pockets[0].x==252 && _drill.pockets[0].y==265 && _drill.pockets[1].rx==45 && _drill.rocks[0].x==581,"native deterministic terrain matches the browser golden layout");
    var _geometry=json_stringify(_drill.pockets);pocket_retry(_drill);rh_terrain_configure(_s.chapter,999,"extreme");
    rh_expect(json_stringify(_drill.pockets)==_geometry && _drill.terrain.seed==2067782935 && _drill.scansRemaining==1,"retry and repeated terrain configuration retain known geometry and restore only one scan");
    _s=rh_new({difficulty:"extreme",seed:7});rh_campaign_enter(_s,"ice");rh_expect(array_length(_s.chapter.driller.rocks)==7 && _s.chapter.driller.pockets[0].rx<32,"Extreme changes actual rock density and pocket size");
    _s=rh_new({difficulty:"normal",seed:8});rh_campaign_enter(_s,"ice");rh_expect(json_stringify(_s.chapter.driller.pockets)!=_geometry,"a different mission seed changes the real drilling layout");
    for(var _i=0;_i<3;++_i){var _modes=["normal","hard","extreme"];_s=rh_new({difficulty:_modes[_i],seed:7});rh_start(_s);rh_choose_story(_s,"begin");_s.ship.fuel=0;rh_frames(_s,8400,_none);rh_expect(_s.phase=="surface" && _s.flight.completed && _s.ship.fuel==0,"every native difficulty keeps empty-fuel recovery playable");}
    show_debug_message("CONTROLS NATIVE TEST PASS: actual difficulty rules, guarded automatic doors, seed-preserving retry and empty-fuel recovery");
}
function rh_route_tests(){
    var _r=rh_route_create("surface"),_off={x:450,y:200},_on={x:450,y:420};
    rh_route_update(_r,.05,{x:450,y:462});rh_expect(_r.onRoute,"marked cargo lane includes its visible edge");
    repeat(6)rh_route_update(_r,.05,_off);rh_expect(_r.warning && !_r.resetRequested,"off-lane boot marks warn before the section limit");
    var _snapshot=json_stringify(_r);rh_route_update(_r,10,_off,false);rh_route_update(_r,-1,_off);rh_expect(json_stringify(_r)==_snapshot,"inactive or invalid route updates freeze all warnings");
    repeat(3)rh_route_update(_r,.05,_on);rh_expect(_r.outsideTime==0 && !_r.warning,"returning to the lane clears boot marks twice as fast");
    repeat(100)rh_route_update(_r,.05,_off);rh_expect(_r.resetRequested && _r.outsideTime==5,"normal lane limit latches after five active seconds");
    _snapshot=json_stringify(_r);rh_route_update(_r,.05,_on);rh_expect(json_stringify(_r)==_snapshot,"a requested restart cannot be cleared by a late step");
    var _s=rh_new({difficulty:"normal",seed:7});rh_start(_s);rh_choose_story(_s,"begin");_s.flight.gateIndex=5;_s.flight.gatesPassed=5;_s.ship.x=650;rh_land(_s,650);rh_test_continue(_s);rh_save(_s,"clean cargo start");
    _s.player.x=450;_s.player.y=200;rh_frames(_s,301,rh_input());rh_expect(_s.player.x==150 && _s.mission.routeRestarts.surface==1 && _s.mission.seed==7 && array_contains(_s.mission.discoveries,"v3-gravity"),"outside grace restores the actual cargo checkpoint while preserving seed and earned knowledge");
    _s.paused=true;_snapshot=json_stringify(_s);rh_frames(_s,120,rh_input());rh_expect(json_stringify(_s)==_snapshot,"parent pause freezes route state and section restarts");
    _s.paused=false;_s.tasks.batteryDelivered=true;_s.player.x=800;_s.player.y=265;rh_frames(_s,1,rh_input());rh_expect(_s.phase=="interior" && is_undefined(_s.routeChallenge),"automatic room handoff clears the completed route without a stale hazard update");
    show_debug_message("ROUTE NATIVE TEST PASS: visible boundaries, grace, warning, recovery, frozen time and checkpoint reset");
}
function rh_grade_tests(){
    var _s=rh_new({difficulty:"hard",seed:7});_s.flight.completed=true;_s.flight.gatesPassed=5;_s.ship.fuel=29;
    rh_expect(rh_grade_stage(_s,"descent")==2,"Hard fuel threshold changes actual landing perfection");_s.ship.fuel=30;rh_expect(rh_grade_stage(_s,"descent")==3,"Hard precise unassisted landing can earn three stars");_s.flight.assisted=true;rh_expect(rh_grade_stage(_s,"descent")==2,"safe reserve assistance completes a harder landing without claiming perfection");
    _s=rh_new({difficulty:"extreme",seed:7});rh_campaign_enter(_s,"circuit");_s.chapter.fixed=true;rh_flag_set(_s,"inverterFixed");variable_struct_set(_s.mission.narrative.decisions,"circuit-evidence",{attempts:2,mistakes:1,resolved:true,lastChoice:"trace-inverter"});
    rh_expect(rh_grade_stage(_s,"circuit")==2,"Extreme counts a corrected wrong answer in the current attempt");rh_stage_start(_s,"circuit",true);rh_expect(rh_grade_stage(_s,"circuit")==3,"a clean retry retains learning and can still earn Extreme perfection");
    rh_flag_set(_s,"returnedToEarth");rh_expect(rh_mission_stars(_s)==1,"harder mission perfection requires records for every core stage");
    show_debug_message("GRADE NATIVE TEST PASS: actual thresholds, safe completion, current-attempt correction and complete mission evidence");
}
function rh_test_continue(_s){return !is_undefined(_s.story) && rh_choose_story(_s,_s.story.choices[0].id);}
function rh_test_radiation_route(_s){
    rh_test_continue(_s);rh_test_use(_s,150,170);rh_test_use(_s,625,315);
    rh_test_use(_s,150,365);rh_test_use(_s,440,440);rh_test_use(_s,810,425);
    rh_test_use(_s,815,175);rh_campaign_frames(_s,660,rh_input());rh_test_use(_s,700,250);rh_campaign_frames(_s,510,rh_input());
    rh_test_use(_s,655,157);rh_test_use(_s,868,468);
}
function rh_deep_tests() {
    var _s=rh_new(),_none=rh_input();
    rh_expect(variable_struct_exists(_s.mission,"narrative"),"deep native mission retains evidence-decision history");
    rh_campaign_enter(_s,"circuit");rh_test_continue(_s);
    rh_test_use(_s,240,220);rh_test_continue(_s);rh_test_use(_s,470,350);rh_test_continue(_s);
    var _resources=json_stringify(_s.mission.resources);rh_test_use(_s,730,220);
    rh_expect(_s.story.id=="narrative:circuit-evidence","deep circuit asks player to compare both real clues before sending evidence");
    rh_choose_story(_s,"clean-glass");
    rh_expect(_s.story.id=="narrative:circuit-evidence" && !_s.chapter.sent && json_stringify(_s.mission.resources)==_resources,"wrong-first circuit explanation permits correction without spending or sending");
    rh_choose_story(_s,"trace-inverter");
    rh_expect(_s.story.id=="circuit:plan" && !_s.chapter.sent,"correct circuit evidence opens deliberate Earth confirmation without granting it");
    rh_choose_story(_s,"confirm");rh_campaign_frames(_s,780,_none);rh_test_use(_s,730,220);rh_choose_story(_s,"replace");
    rh_expect(_s.chapter.fixed && rh_flag(_s,"inverterFixed"),"deep evidence route still requires the real delayed repair");
    rh_campaign_enter(_s,"return");rh_test_continue(_s);var _readiness=json_stringify(_s.chapter.readiness);rh_test_use(_s,185,185);
    rh_expect(_s.story.id=="narrative:return-plan","deep return asks for a crew plan before readiness work");rh_choose_story(_s,"engines-first");
    rh_expect(_s.story.id=="narrative:return-plan" && !_s.chapter.readiness.weather && !_s.chapter.readiness.crew,"wrong-first return plan cannot grant readiness");rh_choose_story(_s,"crew-checklist");
    rh_expect(is_undefined(_s.story) && json_stringify(_s.chapter.readiness)==_readiness,"correct return plan grants no readiness and preserves already sufficient carried stocks");
    rh_campaign_enter(_s,"garden");rh_test_continue(_s);_resources=json_stringify(_s.mission.resources);rh_test_use(_s,240,220);rh_choose_story(_s,"bigger-is-better");
    rh_expect(_s.story.id=="narrative:plant-comparison" && !_s.chapter.planted && json_stringify(_s.mission.resources)==_resources,"OSDR wrong-first comparison cannot invent crop growth or spend supplies");rh_choose_story(_s,"matched-controls");
    rh_expect(_s.story.id=="garden:plant" && !_s.chapter.planted && json_stringify(_s.mission.resources)==_resources,"matched plant groups open the fictional tray job without importing a study yield");
    var _memory=variable_struct_get(_s.mission.narrative.decisions,"plant-comparison");_s=rh_retry(_s);
    var _retained=variable_struct_get(_s.mission.narrative.decisions,"plant-comparison");rh_expect(_retained.resolved && _retained.mistakes==1 && _retained.attempts==_memory.attempts,"native retry remembers learned corrections without replaying attempts");
    var _before=array_length(_s.mission.discoveries);rh_science_earn(_s,"garden");var _after=array_length(_s.mission.discoveries);rh_science_earn(_s,"garden");
    rh_expect(_after>=_before && array_length(_s.mission.discoveries)==_after && array_contains(_s.mission.discoveries,"v3-plant-stress"),"earned OSDR cards have persistent distinct IDs and cannot be duplicated");
    rh_flag_set(_s,"returnedToEarth");rh_flag_set(_s,"radiationMissionComplete");rh_flag_set(_s,"radiationCrewGathered");rh_flag_set(_s,"radiationVentilationKept");var _endings=rh_ending_callbacks(_s);
    rh_expect(array_length(_endings)==4 && string_pos("storm room",_endings[2].text)>0,"native Earth callbacks remember the protected crew and preserve four distinct voices");
    show_debug_message("DEEP NATIVE TEST PASS: evidence decisions, recoverable wrong-first answers and real chapter guards");
}
function rh_radiation_tests(){
    var _s=rh_new(),_none=rh_input();rh_campaign_enter(_s,"radiation");var _snapshot=json_stringify(_s.chapter);rh_campaign_frames(_s,120,_none);
    rh_expect(json_stringify(_s.chapter)==_snapshot,"radiation introduction freezes alert and walking crew while reading");rh_test_continue(_s);
    var _resources=json_stringify(_s.mission.resources);rh_test_use(_s,868,468);rh_test_use(_s,625,315);
    rh_expect(!_s.chapter.complete && !_s.chapter.shelterChosen,"radiation evidence is required before shelter or exit");rh_test_use(_s,150,170);rh_test_use(_s,355,157);rh_test_use(_s,350,365);
    rh_expect(!_s.chapter.shelterChosen && !_s.chapter.complete,"a clear window or open workshop cannot replace the protected storm room");rh_test_use(_s,625,315);rh_test_use(_s,700,250);
    rh_expect(!_s.chapter.headcountConfirmed && _s.chapter.waitTime==0,"missing crewmates prevent an early headcount and alert wait");
    rh_test_use(_s,150,365);rh_test_use(_s,440,440);rh_test_use(_s,810,425);rh_test_use(_s,815,175);rh_campaign_frames(_s,660,_none);
    rh_expect(rh_radiation_crew_inside(_s.chapter) && rh_flag(_s,"radiationCrewGathered") && !_s.chapter.alertEnded,"every called crew actor physically walks to the room before alert progress");rh_test_use(_s,700,250);rh_campaign_frames(_s,120,_none);
    rh_expect(_s.chapter.headcountConfirmed && _s.chapter.waitTime>=2 && !_s.chapter.alertEnded,"ventilation and a real headcount start the compressed local alert wait");
    _s.paused=true;_snapshot=json_stringify(_s);rh_campaign_frames(_s,120,_none);rh_expect(json_stringify(_s)==_snapshot,"pause freezes shelter motion, alerts and resources");_s.paused=false;
    var _wait=_s.chapter.waitTime;_s.player.x=120;_s.player.y=440;rh_campaign_frames(_s,600,_none);
    rh_expect(_s.chapter.waitTime==_wait && !_s.chapter.alertEnded,"leaving the shelter cannot silently finish the active alert");
    _s.player.x=700;_s.player.y=250;_s.chapter.ventilationOn=false;rh_campaign_frames(_s,1,_none);
    rh_expect(!_s.chapter.headcountConfirmed && _s.chapter.waitTime==0 && !_s.chapter.allClearRead,"stopping ventilation invalidates the safety check and all-clear");rh_test_use(_s,815,175);rh_test_use(_s,700,250);rh_campaign_frames(_s,510,_none);
    rh_expect(_s.chapter.alertEnded && !_s.chapter.complete && !_s.chapter.allClearRead,"elapsed alert never skips the local all-clear reading or exit");
    var _monitorCopy=json_parse(json_stringify(_s.chapter));rh_expect(rh_radiation_nearest(_monitorCopy,{x:680,y:215})=="status","required unread monitor takes priority over completed nearby crew work");
    rh_radiation_update(_monitorCopy,.05,{x:400,y:400},{pointer:{x:655,y:174,pressed:true}});rh_expect(!_monitorCopy.allClearRead,"a distant monitor click cannot read the local all-clear");
    rh_radiation_update(_monitorCopy,.05,{x:680,y:215});rh_radiation_update(_monitorCopy,.05,{x:680,y:215},{pointer:{x:655,y:174,pressed:true}});
    rh_expect(_monitorCopy.allClearRead && is_undefined(_monitorCopy.prompt) && _monitorCopy.target=="exit" && !_monitorCopy.messagePriority,"a nearby visible-monitor click reads the all-clear and retires completed prompts");
    rh_radiation_update(_monitorCopy,.05,{x:850,y:450});rh_expect(_monitorCopy.complete && _monitorCopy.flags.radiationMissionComplete,"after the explicit monitor read, walking to the hatch completes without redundant E");
rh_test_use(_s,868,468);rh_expect(_s.phase=="radiation","an ended alert still requires reading its actual all-clear");rh_test_use(_s,655,157);
    rh_expect(_s.chapter.allClearRead && rh_flag(_s,"radiationAlertResolved") && string_pos("Background space radiation remains",_s.message)>0,"the local all-clear explicitly leaves background space radiation");rh_test_use(_s,868,468);
    rh_expect(_s.phase=="ice" && rh_flag(_s,"radiationMissionComplete") && json_stringify(_s.mission.resources)==_resources,"shelter sequence reaches ice with no invented dose or resource damage");
    rh_expect(array_contains(_s.mission.discoveries,"rad-particles") && array_contains(_s.mission.discoveries,"rad-shelter"),"completed shelter work earns source-backed particle and shielding cards");
    show_debug_message("RADIATION NATIVE TEST PASS: evidence, wrong rooms, actual crew motion, ventilation, headcount, pause, outside wait and honest all-clear");
}
function rh_opening_tests() {
    var _s=rh_new();rh_expect(variable_struct_exists(_s,"opening"),"deep native opening owns serializable setpiece state");
    rh_start(_s);rh_choose_story(_s,"begin");var _input=rh_input();_input.left=true;_input.thrust=true;rh_frames(_s,372,_input);
    rh_expect(_s.ship.fault && _s.opening.cue.id=="booster-fault" && _s.opening.enginePulse<.55,"native booster cue matches reduced engine lift");rh_frames(_s,132,_input);
    rh_expect(!_s.ship.fault && array_contains(_s.opening.seen,"booster-restored") && _s.opening.enginePulse>.95,"native booster restore follows actual valve recovery");
    var _dust=rh_opening_create(),_t={elapsed:30,gateIndex:2,completed:false,recovering:false,fault:false,y:265,vx:0,throttle:0,steer:0};
    repeat(120)rh_opening_update(_dust,1/60,_t);rh_expect(_dust.dust>.5 && !_dust.beaconBoost,"native dust follows actual course progress before brighter ground lights");
    repeat(240)rh_opening_update(_dust,1/60,_t);rh_expect(_dust.beaconBoost && _dust.dust<.4,"native crew lights improve dust visibility without granting a gate");
    _t.gateIndex=3;repeat(300)rh_opening_update(_dust,1/60,_t);rh_expect(_dust.dust<.05,"native clearing the dust turn settles the effect");
    _s.paused=true;var _snapshot=json_stringify(_s);rh_frames(_s,120,_input);rh_expect(json_stringify(_s)==_snapshot,"native pause freezes opening cues and physics together");
    _s=rh_retry(_s);rh_expect(_s.opening.cueSerial==0 && array_length(_s.opening.seen)==0,"native retry resets unfinished setpieces without queued cues");
    show_debug_message("DEEP OPENING TEST PASS: actual fault/lift, dust/light cause, pause and serialized retry");
}
