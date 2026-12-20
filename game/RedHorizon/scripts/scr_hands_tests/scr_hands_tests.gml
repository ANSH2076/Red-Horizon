/// Public station inputs, never completion flags or invented elapsed work.
function rh_station_click_test(_s,_x,_y){var _input=rh_input();_input.pointer={x:_x,y:_y,pressed:true};if(rh_is_campaign(_s.phase))rh_campaign_tick(_s,1/60,_input);else rh_tick(_s,1/60,_input);}
function rh_test_solve_station(_s){
    if(!is_struct(_s.stationChallenge))return;
    var _c=_s.stationChallenge,_none=rh_input();
    if(_c.kind=="cables")for(var _i=0;_i<3;++_i){var _row=0;while(_c.order[_row]!=_i)_row++;rh_station_click_test(_s,280,190+_i*100);rh_station_click_test(_s,680,190+_row*100);}
    if(_c.kind=="filter")for(var _i=0;_i<3;++_i){rh_station_click_test(_s,300+_i*180,385-_c.targets[_i]*45);rh_station_click_test(_s,300+_i*180,452);}
    if(_c.kind=="seal")for(var _i=0;_i<array_length(_c.points);++_i)rh_station_click_test(_s,_c.points[_i].x,_c.points[_i].y);
    if(_c.kind=="inverter"){rh_station_click_test(_s,300+_c.faultBranch*180,270);rh_station_click_test(_s,480,452);}
    if(_c.kind=="meal")for(var _i=0;_i<3;++_i)rh_station_click_test(_s,300+_i*180,320);
    if(_c.kind=="grow"){for(var _i=0;_i<3;++_i)rh_station_click_test(_s,320+_i*160,330);rh_station_click_test(_s,480,170);repeat(150)rh_station_advance(_s,1/60,_none);}
    if(_c.kind=="relay"){rh_station_click_test(_s,_c.target.x,_c.target.y);repeat(150)rh_station_advance(_s,1/60,_none);}
    if(_c.kind=="signal"){
        rh_station_click_test(_s,_c.target.x,_c.target.y);
        while(_c.channel!=_c.targetChannel){var _press=rh_input();_press.interact=true;rh_station_advance(_s,1/60,_press);}
        repeat(50)rh_station_advance(_s,1/60,_none);
    }
    rh_station_advance(_s,1/60,_none);
}
function rh_hands_tests(){
    var _s=rh_new({seed:7}),_none=rh_input();rh_expect(variable_struct_exists(_s,"stationChallenge"),"native mission owns explicit hands-on station state");
    for(var _i=0;_i<4;++_i){var _kinds=["cables","filter","seal","signal"],_c=rh_station_create(_kinds[_i]);repeat(120)rh_station_update(_c,1/60,{});rh_expect(!_c.completed && _c.progress==0,"waiting alone cannot complete a native hands-on task");}
    _s.phase="surface";rh_stage_start(_s,"surface");_s.player.x=760;_s.player.y=350;_s.player.carrying="battery";rh_save(_s,"battery board");rh_interact(_s);
    rh_expect(is_struct(_s.stationChallenge) && !_s.tasks.batteryDelivered && _s.player.carrying=="battery","battery E opens actual matching work before delivery");
    var _clock=_s.time,_resources=json_stringify(_s.mission.resources);rh_frames(_s,120,_none);
    rh_expect(_s.time==_clock && json_stringify(_s.mission.resources)==_resources && !_s.tasks.batteryDelivered,"station planning freezes world time and resources without granting the task");
    _s.paused=true;var _snapshot=json_stringify(_s);rh_frames(_s,60,_none);rh_expect(json_stringify(_s)==_snapshot,"pause freezes station cursor and world together");_s.paused=false;
    var _wrongRow=0;while(_s.stationChallenge.order[_wrongRow]==0)_wrongRow++;rh_station_click_test(_s,280,190);rh_station_click_test(_s,680,190+_wrongRow*100);rh_expect(!_s.stationChallenge.completed && _s.stationChallenge.mistakes==1,"wrong cable matching stays correctable and cannot power the airlock");rh_test_solve_station(_s);
    rh_expect(_s.tasks.batteryDelivered && _s.player.carrying=="" && is_undefined(_s.stationChallenge),"three real cable matches apply delivery once");
    rh_expect(variable_struct_get(_s.mission.stageStats,"surface").mistakes==1,"wrong station connections count once in the current attempt");
    _s=rh_new({seed:7});_s.phase="interior";_s.player.x=750;_s.player.y=350;_s.player.carrying="spare";rh_interact(_s);
    rh_expect(_s.tasks.spareInstalled && is_struct(_s.stationChallenge) && !_s.tasks.airFixed,"fitting the filter opens its real latch task immediately");rh_test_solve_station(_s);rh_expect(_s.tasks.airFixed,"three aligned catches complete the native air filter");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"greenhouse");rh_test_continue(_s);_s.chapter.mode="repair";_s.chapter.found[0]=true;_s.chapter.diagnosed=true;
    rh_station_begin(_s,"greenhouse-repair","seal",{choice:"repair:0"});rh_test_solve_station(_s);
    rh_expect(_s.chapter.repaired[0] && _s.mission.resources.water==60 && _s.mission.resources.power==65,"tracing the greenhouse seam applies its existing finite repair cost");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"circuit");rh_test_continue(_s);rh_station_begin(_s,"circuit-replace","inverter");var _board=_s.stationChallenge;rh_test_solve_station(_s);
    rh_expect(_s.chapter.fixed && _s.mission.resources.spareParts==7 && _s.mission.resources.power==67,"real inverter wiring consumes its part and power once");rh_station_finish(_s,_board);rh_expect(_s.mission.resources.spareParts==7 && _s.mission.resources.power==67,"repeating a completed board cannot spend or reward again");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"leak");rh_test_continue(_s);rh_leak_test_patch(_s);rh_expect(_s.leak.pressureVerified && array_contains(_s.leak.discoveries,"seal"),"authored patch and pressure test earn seal discovery");
    var _hold=rh_input();_hold.held=true;_s.player.x=470;_s.player.y=350;rh_campaign_frames(_s,100,_hold);rh_expect(_s.leak.insulationFixed && array_contains(_s.leak.discoveries,"insulation"),"actual held-E MLI work earns insulation without generic station bypass");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"garden");rh_test_continue(_s);rh_station_begin(_s,"garden-plant","grow",{variant:"grow"});rh_test_solve_station(_s);rh_expect(_s.chapter.planted && _s.mission.resources.water==62 && rh_flag(_s,"cropExpanded"),"grow-tray fittings apply the existing water and light consequence");
    rh_station_begin(_s,"garden-meal","meal",{variant:"meal",choice:"fresh"});rh_test_solve_station(_s);rh_expect(_s.chapter.fed && rh_flag(_s,"freshMeal"),"matching meal supplies feeds the crew after actual work");
    rh_station_begin(_s,"garden-health","signal",{variant:"health"});rh_test_solve_station(_s);rh_expect(_s.chapter.health && rh_flag(_s,"healthRecorded"),"aiming and tuning links the fictional crew sensor");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"comms");rh_test_continue(_s);_s.chapter.camera=true;rh_station_begin(_s,"comms-align","relay");rh_test_solve_station(_s);rh_expect(_s.chapter.tuned,"real reticle and channel alignment restores the relay");
    show_debug_message("HANDS-ON NATIVE TEST PASS: four task kinds, real cable work, frozen world, pause and success guard");
}
function rh_hands_solar_tests(){
    var _s=rh_new({seed:7}),_none=rh_input();rh_campaign_enter(_s,"solar");rh_test_continue(_s);rh_choose_story(_s,"dust");rh_choose_story(_s,"output");rh_choose_story(_s,"diagnose");
    rh_expect(!rh_choose_story(_s,"start") && _s.chapter.mode=="investigate","solar departure stays blocked until the simulated gust all-clear");rh_choose_story(_s,"all-clear");rh_choose_story(_s,"start");
    var _right=rh_input();_right.right=true;rh_campaign_frames(_s,13,_right);rh_expect(_s.chapter.x==1 && _s.chapter.tiles[rh_solar_tile(_s.chapter)].progress==1,"moving onto a panel clears dust immediately without waiting or holding E");
    _s.chapter.x=2;_s.chapter.y=1;var _press=rh_input();_press.interact=true;rh_campaign_tick(_s,1/60,_press);var _suit=_s.chapter.suit,_clock=_s.time;rh_campaign_frames(_s,120,_none);
    rh_expect(is_struct(_s.chapter.repair) && _s.chapter.suit==_suit && _s.time==_clock,"isolated solar cable planning freezes suit and world time");
    var _grab=rh_input();_grab.interact=true;rh_campaign_tick(_s,1/60,_grab);var _click=rh_input();_click.pointer={x:650,y:260,pressed:true};rh_campaign_tick(_s,1/60,_click);rh_expect(_s.chapter.repair.plug.x<650,"pointer target moves the physical solar plug without teleporting");
    var _frames=0;while(is_struct(_s.chapter.repair) && _frames<150){rh_campaign_tick(_s,1/60,_none);_frames++;}
    rh_expect(_s.chapter.connectors[0].repaired && is_undefined(_s.chapter.repair),"guiding the loose plug physically into the socket repairs the connector");
    _s.chapter.x=4;_s.chapter.y=3;rh_campaign_tick(_s,1/60,_press);rh_campaign_tick(_s,1/60,_grab);var _matchedBefore=json_stringify(_s.chapter.connectors[1].matched);rh_campaign_retry(_s);
    rh_expect(is_undefined(_s.chapter.repair) && json_stringify(_s.chapter.connectors[1].matched)==_matchedBefore && _s.chapter.connectors[0].repaired,"solar return cancels the loose-plug task safely and retains completed work");
    rh_solar_finish(_s);rh_expect(rh_flag(_s,"powerShortagePending") && _s.chapter.efficiency<_s.chapter.cleaningEfficiency+1,"an unrepaired connector keeps an honest partial power outcome");
    show_debug_message("SOLAR HANDS-ON NATIVE TEST PASS: all-clear, movement cleaning, physical plug travel and safe partial return");
}
function rh_hands_survey_tests(){
    var _s=rh_new({seed:7}),_none=rh_input();rh_campaign_enter(_s,"explore");rh_test_continue(_s);_s.player.x=280;_s.player.y=180;var _press=rh_input();_press.interact=true;rh_campaign_tick(_s,1/60,_press);
    var _battery=_s.chapter.resources.battery,_score=_s.chapter.resources.scienceScore,_actorX=_s.player.x;rh_campaign_frames(_s,120,_none);
    rh_expect(_s.chapter.phase=="surveying" && _s.chapter.surveyProgress==0 && _s.chapter.resources.battery==_battery,"waiting cannot complete a drone survey or spend scan battery");
    _s.paused=true;var _snapshot=json_stringify(_s);rh_campaign_frames(_s,60,_press);rh_expect(json_stringify(_s)==_snapshot,"pause freezes direct drone controls and saved scan knowledge");_s.paused=false;
    for(var _i=0;_i<3;++_i){var _point=_s.chapter.landmarks[_i],_click=rh_input();_click.pointer={x:_point.x,y:_point.y,pressed:true};rh_campaign_tick(_s,1/60,_click);var _frames=0;while(!_point.scanned && _frames<400){rh_campaign_tick(_s,1/60,_none);_frames++;}}
    rh_expect(_s.chapter.phase=="sampling" && abs(_s.chapter.resources.battery-(_battery-16))*100000000<1 && _s.chapter.resources.scienceScore==_score+5,"flying to three real scan positions spends exactly the short survey budget and earns science once");
    rh_expect(_s.player.x==_actorX,"drone inputs leave the astronaut in place");rh_station_begin(_s,"explore-seal","seal");rh_test_solve_station(_s);rh_expect(_s.chapter.phase=="sealing" && _s.chapter.flags.sampleCollected,"sample protection starts only after tracing its real seal");
    _s=rh_new({seed:7});rh_campaign_enter(_s,"return");rh_test_continue(_s);rh_station_begin(_s,"return-harness","filter",{variant:"harness"});rh_test_solve_station(_s);
    rh_expect(_s.chapter.harnessChecked && is_struct(_s.chapter.process) && !_s.chapter.readiness.crew,"preflight harness work precedes the real crew-service process");
    show_debug_message("SURVEY HANDS-ON NATIVE TEST PASS: real piloting, paused input, exact scan cost, sample seal and preflight harness");
}
