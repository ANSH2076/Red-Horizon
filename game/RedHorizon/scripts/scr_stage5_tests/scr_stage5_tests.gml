function stage5_assert(_ok,_label) {
    if(!_ok) {show_debug_message("ERROR: STAGE5 "+_label);game_end();return false;}
    show_debug_message("PASS: "+_label);return true;
}
function stage5_tick_test(_s,_seconds,_p,_use) {
    repeat(ceil(_seconds*60))stage5_update(_s,1/60,{use:_use},_p);
}
function stage5_tests() {
    var _s=stage5_state(),_objects=stage5_objects(),_idle={x:120,y:440};
    stage5_assert(!stage5_use(_s,_idle)&&!_s.patchCarried,"proximity guard");
    stage5_use(_s,_objects[0]);stage5_assert(!_s.pressureRestored,"seal-before-fill guard");
    stage5_tick_test(_s,2,_objects[2],true);stage5_assert(!_s.leakSealed,"patch required");
    stage5_use(_s,_objects[1]);stage5_tick_test(_s,1,_objects[2],true);
    stage5_tick_test(_s,0.1,_idle,true);stage5_assert(_s.sealProgress==0,"interrupted hold resets");
    stage5_tick_test(_s,2,_objects[2],true);stage5_assert(_s.leakSealed&&!_s.patchCarried,"seal installation");
    stage5_use(_s,_objects[3]);stage5_assert(_s.mode=="off","pressure before oxygen");
    stage5_use(_s,_objects[0]);stage5_assert(_s.pressure>=82&&_s.oxygen<76,"pressure distinct from oxygen");
    var _checkpoint=json_stringify(_s),_water=_s.water,_battery=_s.battery;
    stage5_use(_s,_objects[3]);stage5_tick_test(_s,3,_idle,false);
    stage5_assert(_s.water<_water&&_s.battery<_battery&&_s.oxygen>48,"oxygen uses water and power");
    var _saved=json_stringify(_s);_s.paused=true;var _paused=json_stringify(_s);
    stage5_tick_test(_s,3,_objects[2],true);stage5_use(_s,_objects[4]);
    stage5_assert(json_stringify(_s)==_paused,"pause freezes resources");_s=json_parse(_saved);
    stage5_tick_test(_s,1.8,_objects[4],true);stage5_use(_s,_objects[4]);
    stage5_assert(_s.mode=="heat"&&_s.insulationFixed,"heater takes shared circuit");
    _water=_s.water;var _temp=_s.temperature;stage5_tick_test(_s,2,_idle,false);
    stage5_assert(_s.temperature>_temp&&_s.water==_water,"heating consumes no water");
    _s=json_parse(_checkpoint);stage5_assert(_s.checkpoint=="air-ready"&&_s.water==48,"safe checkpoint restores supplies");
    var _poor=json_parse(_checkpoint);_poor.water=0;_poor.oxygen=18;
    stage5_tick_test(_poor,1.8,_objects[4],true);stage5_use(_poor,_objects[4]);stage5_tick_test(_poor,20,_idle,false);
    stage5_assert(_poor.heatRestored&&_poor.checkpoint=="air-ready","heating cannot save an unrecoverable checkpoint");
    stage5_use(_s,_objects[3]);stage5_tick_test(_s,13,_idle,false);
    stage5_tick_test(_s,1.8,_objects[4],true);stage5_use(_s,_objects[4]);stage5_tick_test(_s,20,_idle,false);
    stage5_assert(_s.allStable&&_s.phase!="complete","stable systems need hatch action");
    stage5_use(_s,_objects[5]);stage5_assert(_s.phase=="complete","full mission completion");
    _saved=json_stringify(_s);stage5_tick_test(_s,20,_idle,false);stage5_assert(json_stringify(_s)==_saved,"ending freezes resources");
    show_debug_message("MISSION TEST PASS");game_end();
}
