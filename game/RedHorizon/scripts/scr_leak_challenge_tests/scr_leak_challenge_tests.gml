function leak_demo_assert(_ok,_label){if(!_ok){show_debug_message("ERROR: CHALLENGE "+_label);game_end();return false;}show_debug_message("PASS: "+_label);return true;}
function leak_demo_read_test(_s){while(_s.activeDiscovery!="")leak_demo_dismiss_discovery(_s);}
function leak_demo_tick(_s,_seconds,_p,_use=false){leak_demo_read_test(_s);repeat(ceil(_seconds*60))leak_demo_update(_s,1/60,{use:_use},_p);}
function leak_demo_patch_test(_s){var _site=leak_demo_sites()[_s.caseId];leak_demo_use(_s,_site);leak_demo_use(_s,{x:180,y:400});leak_demo_use(_s,_site);leak_demo_repair(_s,{moveX:-_s.patchX,moveY:-_s.patchY});leak_demo_repair(_s,{confirm:true});for(var _i=0;_i<3;_i++)leak_demo_repair(_s,{tab:_i});leak_demo_repair(_s,{confirm:true});}
function leak_demo_ready_test(_s){leak_demo_patch_test(_s);leak_demo_use(_s,leak_demo_sites()[_s.caseId]);leak_demo_tick(_s,4.2,{x:180,y:400});leak_demo_read_test(_s);leak_demo_use(_s,{x:240,y:230});leak_demo_read_test(_s);}
function leak_demo_oxygen_test(_s){leak_demo_use(_s,{x:735,y:390});leak_demo_operate(_s,{water:true});if(_s.gasRoute!=1)leak_demo_operate(_s,{route:true});repeat(3){leak_demo_tick(_s,1,{x:735,y:390});leak_demo_operate(_s,{pulse:true});}leak_demo_read_test(_s);}
function leak_demo_heat_test(_s){leak_demo_tick(_s,1.8,{x:470,y:390},true);leak_demo_read_test(_s);leak_demo_use(_s,{x:470,y:390});leak_demo_operate(_s,{sensor:true});leak_demo_operate(_s,{power:2});repeat(900){if(_s.temperature>=75)break;leak_demo_update(_s,1/60,{use:false},{x:470,y:390});}leak_demo_operate(_s,{power:1});leak_demo_operate(_s,{lock:true});leak_demo_read_test(_s);}
function leak_demo_finish_test(_s,_heatFirst=false){leak_demo_ready_test(_s);if(_heatFirst){leak_demo_heat_test(_s);leak_demo_oxygen_test(_s);}else {leak_demo_oxygen_test(_s);leak_demo_heat_test(_s);}leak_demo_update(_s,1/60,{use:false},{x:850,y:450});leak_demo_use(_s,{x:850,y:450});}
function leak_challenge_source_tests(){
    var _readingProbe=leak_demo_state();leak_demo_assert(variable_struct_exists(_readingProbe,"activeDiscovery")&&variable_struct_exists(_readingProbe,"audioSerial"),"persistent reading and semantic sound state initialized");
    var _idle={x:180,y:400},_sites=leak_demo_sites(),_s=leak_demo_state();
    leak_demo_assert(_s.phase=="investigate"&&array_length(_sites)==3,"three-site investigation and intro");
    leak_demo_use(_s,{x:50,y:480});leak_demo_assert(!_s.diagnosed,"out-of-range inspection blocked");
    for(var _i=0;_i<3;_i++){_s=leak_demo_state(_i);leak_demo_use(_s,_sites[(_i+1) mod 3]);leak_demo_assert(!_s.diagnosed&&_s.inspected[(_i+1) mod 3],"wrong evidence does not diagnose case "+string(_i));leak_demo_use(_s,_sites[_i]);leak_demo_assert(_s.diagnosed,"correct evidence diagnoses case "+string(_i));}
    _s=leak_demo_state();leak_demo_use(_s,_sites[0]);leak_demo_use(_s,_sites[0]);leak_demo_assert(!_s.repairOpen,"physical kit required");
    leak_demo_use(_s,_idle);leak_demo_use(_s,_sites[0]);leak_demo_repair(_s,{confirm:true});leak_demo_assert(!_s.patchAligned,"misaligned patch rejected");
    var _pressure=_s.pressure;leak_demo_tick(_s,10,_idle);leak_demo_assert(_s.pressure==_pressure,"repair UI freezes resources");
    leak_demo_repair(_s,{moveX:-28,moveY:18});leak_demo_repair(_s,{confirm:true});leak_demo_repair(_s,{tab:0});leak_demo_repair(_s,{confirm:true});leak_demo_assert(!_s.leakSealed,"all three tabs required");
    leak_demo_repair(_s,{tab:1});leak_demo_repair(_s,{tab:2});leak_demo_repair(_s,{confirm:true});leak_demo_assert(_s.leakSealed&&!_s.patchCarried,"complete patch seals and consumes kit");
    leak_demo_use(_s,{x:240,y:230});leak_demo_assert(!_s.pressureRestored,"refill blocked until hold test");
    leak_demo_use(_s,_sites[0]);leak_demo_tick(_s,2,_idle);leak_demo_assert(!_s.pressureVerified,"partial hold is not success");
    leak_demo_tick(_s,2.2,_idle);leak_demo_assert(_s.pressureVerified&&array_length(_s.pressureTrace)>=4,"four-second pressure trace verifies seal");
    leak_demo_read_test(_s);leak_demo_use(_s,{x:240,y:230});leak_demo_read_test(_s);leak_demo_assert(_s.pressureRestored,"verified pressure permits reserve");
    var _before=json_stringify(_s),_o=_s.oxygen,_b=_s.battery;leak_demo_tick(_s,20,_idle);leak_demo_assert(_s.oxygen<=_o&&_s.battery==_b&&!_s.oxygenRestored&&!_s.heatRestored,"waiting never generates oxygen heat or battery");
    _s=json_parse(_before);leak_demo_use(_s,{x:735,y:390});_b=_s.battery;var _w=_s.water;
    leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.battery==_b&&_s.water==_w&&_s.mistakes==0,"missing feed explains without charge");
    leak_demo_operate(_s,{water:true});leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.mistakes==1&&_s.water==_w-1&&_s.battery==_b-2,"wrong gas routing spends a small batch");
    leak_demo_operate(_s,{route:true});leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.mistakes==2&&_s.cellClock==0&&_s.cellNeedle==0,"bad timing resets cell and consumes supplies");
    _o=_s.oxygen;_w=_s.water;_b=_s.battery;leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(abs(_s.oxygen-_o-12)<0.001&&_s.water==_w-3&&_s.battery==_b-4,"correct timed split produces one manual batch");
    var _mistakes=_s.mistakes;leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.mistakes==_mistakes+1,"rapid spam after a split misses the reset meter");
    leak_demo_operate(_s,{cancel:true});leak_demo_assert(_s.task==""&&_s.waterConnected&&_s.gasRoute==1,"cancel preserves oxygen setup");
    _s=json_parse(_before);leak_demo_tick(_s,1.8,{x:470,y:390},true);leak_demo_read_test(_s);leak_demo_use(_s,{x:470,y:390});leak_demo_operate(_s,{power:2});leak_demo_assert(_s.heaterPower==0,"sensor connection required before heating");
    leak_demo_operate(_s,{sensor:true});_b=_s.battery;leak_demo_operate(_s,{lock:true});leak_demo_assert(_s.mistakes==1&&_s.battery==_b-1&&!_s.heatRestored,"early thermostat lock costs one power");
    leak_demo_operate(_s,{power:2});leak_demo_tick(_s,3.5,_idle);leak_demo_assert(_s.mistakes==2&&_s.heaterPower==0&&_s.temperature==58&&!_s.heatRestored,"overheating trips to recoverable warmth");
    leak_demo_operate(_s,{power:1});repeat(300){if(_s.temperature>=76)break;leak_demo_update(_s,1/60,{use:false},_idle);}leak_demo_assert(!_s.heatRestored,"merely crossing green never completes heating");
    leak_demo_operate(_s,{lock:true});leak_demo_assert(_s.heatRestored&&_s.temperature==80&&_s.heaterPower==0&&_s.task=="","manual green lock sets thermostat and closes task");
    _s=json_parse(_before);leak_demo_use(_s,{x:735,y:390});_s.paused=true;var _paused=json_stringify(_s);leak_demo_tick(_s,5,_idle);leak_demo_operate(_s,{water:true});leak_demo_assert(json_stringify(_s)==_paused,"pause freezes station meters and actions");
    _s=json_parse(_before);_s.water=2;leak_demo_update(_s,1/60,{use:false},_idle);leak_demo_assert(_s.setback,"required oxygen water depletion produces setback");leak_demo_use(_s,{x:850,y:450});leak_demo_assert(_s.phase!="complete","setback blocks exit");
    _s=json_parse(_before);_s.battery=4;_s.oxygen=72;leak_demo_use(_s,{x:735,y:390});leak_demo_operate(_s,{water:true});leak_demo_operate(_s,{route:true});leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.oxygenRestored&&_s.setback&&_s.checkpoint!="oxygen-ready","successful last pulse cannot save an impossible heater checkpoint");
    _s=json_parse(_before);leak_demo_oxygen_test(_s);leak_demo_heat_test(_s);leak_demo_update(_s,1/60,{use:false},_idle);leak_demo_use(_s,{x:850,y:450});leak_demo_assert(_s.phase=="complete","serialized safe checkpoint can recover to completion");
    for(var _i=0;_i<3;_i++)for(var _j=0;_j<2;_j++){_s=leak_demo_state(_i);leak_demo_finish_test(_s,_j==1);leak_demo_assert(_s.phase=="complete"&&array_length(_s.discoveries)==5,"manual route completes case "+string(_i)+" order "+string(_j));}
    leak_demo_assert(_s.breakfastSaved,"clean manual batches preserve optional breakfast water");
    var _end=json_stringify(_s);leak_demo_tick(_s,20,_idle);leak_demo_assert(json_stringify(_s)==_end,"completion freezes state");
    _s=leak_demo_state();leak_demo_update(_s,1/60,{use:false},undefined);leak_demo_assert(is_undefined(_s.prompt)&&_s.hissStrength==0,"missing host player safely clears cue");
    _s=leak_demo_state();leak_demo_ready_test(_s);_s.oxygenRestored=true;_s.heatRestored=true;_s.insulationFixed=true;_s.oxygen=79;_s.temperature=80;_s.battery=0.5;leak_demo_update(_s,1/60,{use:false},_idle);leak_demo_use(_s,{x:850,y:450});leak_demo_assert(!_s.setback&&_s.phase=="complete","completed O2 drift below80 never demands an unnecessary batch");
    _s=leak_demo_state();leak_demo_ready_test(_s);_s.oxygenRestored=true;_s.oxygen=84;_s.heatRestored=true;_s.insulationFixed=true;_s.temperature=70;leak_demo_use(_s,{x:470,y:390});leak_demo_assert(_s.task=="heat"&&!_s.heatRestored,"cooled equipment opens a fresh manual heat task");leak_demo_operate(_s,{sensor:true});leak_demo_operate(_s,{power:1});leak_demo_tick(_s,1,_idle);leak_demo_assert(!_s.allStable&&!_s.heatRestored,"old ready flag cannot bypass a renewed thermostat lock");
    _s=leak_demo_state();leak_demo_ready_test(_s);_s.insulationFixed=true;_s.temperature=76;_s.battery=9;leak_demo_use(_s,{x:470,y:390});leak_demo_operate(_s,{sensor:true});leak_demo_operate(_s,{lock:true});leak_demo_assert(_s.heatRestored&&!_s.setback&&_s.checkpoint=="air-ready","heat-first low battery keeps the earlier recoverable checkpoint");
    _s=leak_demo_state();leak_demo_ready_test(_s);_s.oxygen=72;_s.battery=8;leak_demo_use(_s,{x:735,y:390});leak_demo_operate(_s,{water:true});leak_demo_operate(_s,{route:true});leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.oxygenRestored&&_s.battery==4&&!_s.setback&&_s.checkpoint=="air-ready","oxygen success with insufficient remaining heat budget keeps the earlier checkpoint");
    _s=leak_demo_state();stage5_unlock(_s,"seal");stage5_unlock(_s,"pressure");stage5_unlock(_s,"seal");
    leak_demo_assert(_s.activeDiscovery=="seal"&&array_length(_s.discoveryQueue)==2,"earned facts queue once in award order");
    var _reading=json_stringify(_s);repeat(2700)leak_demo_update(_s,1/60,{use:true},_idle);
    leak_demo_use(_s,_sites[0]);leak_demo_repair(_s,{confirm:true});leak_demo_operate(_s,{water:true});
    leak_demo_assert(json_stringify(_s)==_reading,"45 seconds reading freezes all resources timers and interactions");
    _s=json_parse(json_stringify(_s));leak_demo_dismiss_discovery(_s);leak_demo_assert(_s.activeDiscovery=="pressure"&&_s.readDiscoveries[0]=="seal","Continue advances queue after JSON roundtrip");
    leak_demo_dismiss_discovery(_s);leak_demo_assert(_s.activeDiscovery==""&&array_length(_s.discoveryQueue)==0&&array_length(_s.discoveries)==2&&array_length(_s.readDiscoveries)==2,"reading ends without losing NASA journal");
    var _time=_s.time;leak_demo_update(_s,1/60,{use:false},_idle);leak_demo_assert(_s.time>_time,"resources resume only after final queued card");
    _s=leak_demo_state();leak_demo_ready_test(_s);leak_demo_use(_s,{x:735,y:390});leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.audioSerial==0,"unconnected oxygen attempts remain silent");
    leak_demo_operate(_s,{water:true});leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.audioSerial==0,"failed routing never plays oxygen success sound");
    leak_demo_operate(_s,{route:true});leak_demo_tick(_s,1,_idle);leak_demo_operate(_s,{pulse:true});leak_demo_assert(_s.audioSerial==1&&_s.lastSound=="oxygen-batch","successful manual batch emits one oxygen sound event");
    _s=leak_demo_state();leak_demo_ready_test(_s);leak_demo_tick(_s,1.8,{x:470,y:390},true);leak_demo_read_test(_s);leak_demo_use(_s,{x:470,y:390});leak_demo_operate(_s,{sensor:true});leak_demo_operate(_s,{power:2});leak_demo_tick(_s,3.5,_idle);leak_demo_assert(_s.audioSerial==1&&_s.lastSound=="heater-trip","heater trip emits its warning sound event");
    _s.temperature=76;leak_demo_operate(_s,{lock:true});leak_demo_assert(_s.audioSerial==2&&_s.lastSound=="heat-ready"&&_s.activeDiscovery=="heat","successful lock emits chime before persistent fact");
    _s=leak_demo_state();_s.discoveries=["seal","pressure","insulation"];_s.readDiscoveries=["seal","pressure"];_s.discoveryQueue=[];_s.activeDiscovery="";leak_demo_restore_reading(_s);leak_demo_assert(_s.activeDiscovery=="insulation"&&array_length(_s.discoveryQueue)==1,"Retry reconstructs unread facts absent from the safe snapshot");
    show_debug_message("CHALLENGE SOURCE TEST PASS");
}

// Actual campaign action helpers: no direct completion flags or resource rewards.
function rh_leak_test_action(_s,_kind,_action){var _input=rh_input();variable_struct_set(_input,_kind,_action);rh_campaign_tick(_s,1/60,_input);}
function rh_leak_test_read(_s){while(_s.leak.activeDiscovery!="")rh_leak_test_action(_s,"dismissDiscovery",true);}
function rh_leak_test_patch(_s){
    var _site=leak_demo_sites()[_s.leak.caseId];rh_test_use(_s,_site.x,_site.y);rh_test_use(_s,180,380);rh_test_use(_s,_site.x,_site.y);
    rh_leak_test_action(_s,"repair",{moveX:-28,moveY:18});rh_leak_test_action(_s,"repair",{confirm:true});
    for(var _i=0;_i<3;++_i)rh_leak_test_action(_s,"repair",{tab:_i});rh_leak_test_action(_s,"repair",{confirm:true});
    rh_test_use(_s,_site.x,_site.y);rh_campaign_frames(_s,255,rh_input());rh_leak_test_read(_s);
    rh_test_use(_s,240,200);rh_leak_test_read(_s);
}
function rh_leak_test_oxygen(_s){
    rh_test_use(_s,735,350);rh_leak_test_action(_s,"operate",{water:true});if(_s.leak.gasRoute!=1)rh_leak_test_action(_s,"operate",{route:true});
    repeat(3){rh_campaign_frames(_s,60,rh_input());rh_leak_test_action(_s,"operate",{pulse:true});}rh_leak_test_read(_s);
}
function rh_leak_test_heat(_s){
    _s.player.x=470;_s.player.y=350;var _hold=rh_input();_hold.held=true;rh_campaign_frames(_s,100,_hold);rh_leak_test_read(_s);
    rh_test_use(_s,470,350);rh_leak_test_action(_s,"operate",{sensor:true});rh_leak_test_action(_s,"operate",{power:2});
    var _frames=0;while(_s.leak.temperature<75 && !_s.leak.setback && _frames<900){rh_campaign_tick(_s,1/60,rh_input());_frames++;}
    rh_leak_test_action(_s,"operate",{power:1});rh_leak_test_action(_s,"operate",{lock:true});rh_leak_test_read(_s);
}
function leak_challenge_tests(){
    leak_challenge_source_tests();
    rh_expect(leak_demo_state(int64(8)).caseId==2,"native integer chapter seeds preserve three diagnosis cases");
    var _guard=rh_new({seed:7});rh_campaign_enter(_guard,"leak");rh_test_continue(_guard);_guard.leak.patchCarried=true;rh_station_begin(_guard,"leak-seal","seal");rh_test_solve_station(_guard);rh_station_begin(_guard,"leak-wrap","filter");rh_test_solve_station(_guard);
    rh_expect(!_guard.leak.leakSealed && !_guard.leak.insulationFixed && array_length(_guard.leak.discoveries)==0,"obsolete generic stations cannot bypass authored Stage5 manual work");
    var _s=rh_new({seed:7}),_none=rh_input();_s.mission.resources.water=2;_s.mission.resources.battery=4;rh_campaign_enter(_s,"leak");rh_test_continue(_s);
    rh_expect(_s.leak.water==12 && _s.leak.battery==28 && _s.leak.entryCache.water==10 && _s.leak.entryCache.battery==24,"Stage5 finite entry cabinet records exact deficits");
    var _copy=rh_retry(_s);rh_expect(_copy.leak.water==12 && _copy.leak.entryCache.water==10,"Retry restores the finite entry cache without another grant");
    _s=rh_new({seed:7});var _carriedWater=_s.mission.resources.water,_carriedBattery=_s.mission.resources.battery;rh_campaign_enter(_s,"leak");rh_test_continue(_s);rh_expect(_s.leak.water==_carriedWater && _s.leak.battery==_carriedBattery && _s.mission.resources.water==_carriedWater && _s.mission.resources.battery==_carriedBattery && _s.leak.entryCache.water==0 && _s.leak.entryCache.battery==0,"Stage5 entry preserves higher carried resources");
    rh_leak_test_patch(_s);rh_expect(_s.leak.pressureVerified && _s.leak.pressureRestored,"campaign uses diagnosis patch tabs pressure test and reserve");
    var _saved=_s.saved;stage5_unlock(_s.leak,"insulation");rh_leak_challenge_sync(_s);
    var _reading=json_stringify(_s),_move=rh_input();_move.right=true;_move.interact=true;_move.held=true;rh_campaign_frames(_s,2700,_move);
    rh_expect(json_stringify(_s)==_reading,"campaign fact reading freezes actor host clocks resources and task input for45seconds");
    rh_leak_test_read(_s);_s.leak.mistakes=3;_s.leak.audioSerial=9;_s.leak.lastSound="oxygen-batch";_s.saved=_saved;_copy=rh_retry(_s);
    rh_expect(array_contains(_copy.leak.discoveries,"insulation") && array_contains(_copy.leak.readDiscoveries,"insulation") && _copy.leak.activeDiscovery=="" && _copy.leak.mistakes==3 && _copy.leak.audioSerial==0 && _copy.leak.lastSound=="","Retry preserves earned read union mistakes and clears stale audio");
    _s.saved=_saved;stage5_unlock(_s.leak,"heat");_copy=rh_retry(_s);rh_expect(_copy.leak.activeDiscovery=="heat" && array_length(_copy.leak.discoveryQueue)==1,"Retry reconstructs unread facts earned after its checkpoint");
    _s=_copy;rh_leak_test_read(_s);rh_test_use(_s,735,350);var _x=_s.player.x;rh_campaign_frames(_s,90,_move);rh_expect(_s.player.x==_x && !_s.leak.oxygenRestored,"active OGA freezes actor and cannot finish by waiting");
    rh_leak_test_action(_s,"operate",{water:true});rh_campaign_frames(_s,60,_none);var _oxygen=_s.leak.oxygen;rh_leak_test_action(_s,"operate",{pulse:true});rh_expect(_s.leak.mistakes==4 && _s.leak.oxygen==_oxygen,"campaign wrong gas action charges resources without oxygen");
    var _safe=_s.saved;_s.leak.water=2;rh_campaign_tick(_s,1/60,_none);rh_expect(_s.leak.setback && _s.saved==_safe,"setback never replaces the earlier safe snapshot");_s=rh_retry(_s);rh_leak_test_read(_s);rh_expect(!_s.leak.setback && _s.leak.water>=3 && _s.leak.mistakes==4,"low supply Retry restores recoverable stocks and mistake history");
    var _profiles=["normal","hard","extreme"];
    for(var _i=0;_i<3;++_i)for(var _order=0;_order<2;++_order){
        _s=rh_new({seed:7,difficulty:_profiles[_i]});_s.mission.resources.water=0;_s.mission.resources.battery=0;rh_campaign_enter(_s,"leak");rh_test_continue(_s);rh_leak_test_patch(_s);
        if(_order==0){rh_leak_test_oxygen(_s);rh_leak_test_heat(_s);}else{rh_leak_test_heat(_s);rh_leak_test_oxygen(_s);}
        rh_campaign_tick(_s,1/60,_none);rh_expect(_s.leak.allStable && _s.phase=="leak","manual campaign stations complete both orders under "+_profiles[_i]);
        _s.player.x=860;_s.player.y=450;rh_campaign_tick(_s,1/60,_none);rh_expect(_s.phase=="solar" && rh_flag(_s,"habitatSafe") && array_length(_s.leak.discoveries)==5,"walking into the safe hatch preserves five task discoveries and opens solar");
    }
    show_debug_message("LEAK CHALLENGE CAMPAIGN TEST PASS");
}
