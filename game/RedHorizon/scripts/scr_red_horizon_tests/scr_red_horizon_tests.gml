function rh_expect(_condition,_name) {
    global.rh_checks+=1;
    if(!_condition){show_debug_message("MISSION TEST FAIL: "+_name);throw "MISSION TEST FAIL: "+_name;}
}
function rh_input(){return {left:false,right:false,thrust:false,jump:false,up:false,down:false,interact:false,held:false};}
function rh_frames(_s,_count,_input){repeat(_count)rh_tick(_s,1/60,_input);}
function rh_pilot(_s,_pad) {
    var _gates=rh_approach_gates(),_gate=_s.flight.gateIndex<array_length(_gates)?_gates[_s.flight.gateIndex]:undefined;
    var _x=is_undefined(_gate)?_pad:_gate.x,_direction=_x-_s.ship.x-_s.ship.vx*.85,_input=rh_input();
    _input.left=_direction< -9;_input.right=_direction>9;
    _input.thrust=!is_undefined(_gate) && (_s.ship.y>_gate.y || (_s.ship.y>_gate.y-28 && _s.ship.vy>8));return _input;
}
function rh_fly_test(_s,_pad,_seconds=100) {
    var _gates=rh_approach_gates(),_visits=0;
    repeat(_seconds*60) {
        if(_s.phase!="descent")break;
        var _index=_s.flight.gateIndex;rh_tick(_s,1/60,rh_pilot(_s,_pad));
        if(_s.flight.gateIndex>_index){
            var _gate=_gates[_index];
            rh_expect(_s.flight.gateIndex==_index+1 && point_distance(_s.ship.x,_s.ship.y,_gate.x,_gate.y)<=_gate.radius+2,"native gate requires actual ship contact and cannot skip a beacon");_visits++;
        }
    }
    return _visits;
}
function rh_flight_v3_tests(){
    var _s=rh_new(),_none=rh_input();
    rh_expect(variable_struct_exists(_s,"flight"),"native v3 exposes guided approach progress");
    for(var _route=0;_route<2;++_route){
        _s=rh_new();rh_start(_s);rh_choose_story(_s,"begin");var _visits=rh_fly_test(_s,_route==0?650:1850);
        rh_expect(_s.phase=="surface" && _visits==5 && _s.flight.completed,"native normal route physically passes five beacons and lands");
        rh_expect(_s.flight.elapsed>=30 && _s.flight.elapsed<=42 && !_s.flight.assisted,"native input-driven normal approach lasts30 to42 seconds without reserve help");
        rh_expect(_s.landingPad==(_route==0?"backup":"habitat"),"native pilot retains chosen pad after corridor");
        rh_expect(_s.crewVisible && _s.story.speaker=="Jack / Engineer" && array_length(_s.story.choices)==1,"native touchdown shows named crew and Jack's single-action welcome");
        show_debug_message("NATIVE V3 FLIGHT ROUTE: "+_s.landingPad+" SECONDS: "+string(_s.flight.elapsed));
    }
    _s=rh_new();rh_start(_s);rh_choose_story(_s,"begin");_s.ship.x=1210;_s.ship.y=519;_s.ship.vy=150;rh_frames(_s,60,_none);
    rh_expect(_s.phase=="descent" && _s.flight.gatesPassed==0 && _s.ship.y<520,"native premature ground contact cannot bypass active corridor");
    _s=rh_new();rh_start(_s);var _snapshot=json_stringify(_s);rh_frames(_s,60,_none);rh_expect(json_stringify(_s)==_snapshot,"native reading freezes entire guided flight");rh_choose_story(_s,"begin");_s.paused=true;_snapshot=json_stringify(_s);rh_frames(_s,60,_none);rh_expect(json_stringify(_s)==_snapshot,"native pause freezes entire guided flight");_s.paused=false;
    _snapshot=json_stringify(_s);rh_tick(_s,-1,_none);rh_tick(_s,0,_none);rh_tick(_s,infinity,_none);rh_expect(json_stringify(_s)==_snapshot,"native invalid time cannot advance flight");
    rh_tick(_s,1000,_none);rh_expect(_s.flight.elapsed<=.050001,"native background frame advances at most fifty milliseconds");
    var _wrong=rh_input();_wrong.left=true;_wrong.thrust=true;rh_frames(_s,1080,_wrong);rh_expect(_s.phase=="descent" && _s.flight.assisted,"native wrong-way flight calls reserve assistance");rh_fly_test(_s,1850);rh_expect(_s.phase=="surface" && _s.flight.completed,"native wrong-way recovery finishes physical course");
    _s=rh_new();rh_start(_s);rh_choose_story(_s,"begin");_s.ship.fuel=0;rh_frames(_s,8400,_none);
    rh_expect(_s.phase=="surface" && _s.flight.completed && _s.flight.gatesPassed==5 && _s.flight.assisted && _s.ship.fuel==0,"native empty fuel completes corridor using honest reserve assistance");
    var _landed=json_stringify(_s.flight);rh_choose_story(_s,"continue");rh_frames(_s,60,_wrong);_s=rh_retry(_s);rh_expect(json_stringify(_s.flight)==_landed && _s.story.speaker=="Jack / Engineer","native landed retry restores Jack welcome and completed-flight checkpoint");
    _s=rh_new();rh_start(_s);rh_choose_story(_s,"begin");rh_frames(_s,300,_wrong);_s=rh_retry(_s);rh_expect(_s.flight.elapsed==0 && _s.flight.gatesPassed==0 && _s.ship.fuel==100,"native unfinished-flight retry resets course and fuel");
    show_debug_message("GUIDED FLIGHT V3 TEST PASS: both routes, physical gates, duration, wrong-way recovery, empty fuel, pause and retry");
}
function rh_tests(){
    var _s=rh_new(),_none=rh_input();
    rh_expect(_s.ship.x==1120 && _s.ship.vx==18,"descent begins off course between the two bases");
    rh_start(_s);rh_frames(_s,120,_none);rh_expect(_s.ship.y==45 && _s.time==0,"crew story freezes flight while reading");
    rh_choose_story(_s,"begin");_s.paused=true;rh_frames(_s,120,_none);rh_expect(_s.time==0,"pause freezes opening");
    _s.paused=false;_s.ship.fuel=0;rh_frames(_s,8400,_none);rh_expect(_s.phase=="surface" && _s.ship.landed,"empty fuel still gives a safe soil landing");
    rh_expect(!is_undefined(_s.story),"landing waits for the crew welcome");rh_choose_story(_s,"continue");
    _s.player.x=320;_s.player.y=350;var _right=rh_input();_right.right=true;rh_frames(_s,60,_right);rh_expect(abs(_s.player.x-338)<.1,"crate collision blocks walking through equipment");
    _s.player.x=150;_s.player.y=400;_s.batteryX=180;rh_expect(rh_interact(_s) && _s.player.carrying=="battery","local E picks up the battery");
    _s.player.x=760;_s.player.y=350;rh_expect(rh_interact(_s) && _s.tasks.batteryDelivered,"carried battery connects at socket");
    _s.player.x=800;_s.player.y=265;rh_interact(_s);rh_expect(_s.phase=="interior" && !is_undefined(_s.story),"airlock enters cabin story");rh_choose_story(_s,"continue");
    _s.player.x=250;_s.player.y=355;rh_interact(_s);_s.player.x=750;_s.player.y=350;rh_interact(_s);
    var _hold=rh_input();_hold.held=true;rh_frames(_s,180,_hold);rh_expect(!_s.tasks.airFixed,"holding E alone never silently begins a repair");
    rh_interact(_s);rh_frames(_s,120,_none);rh_expect(_s.tasks.airFixed,"one E starts automatic filter repair after release");
    rh_expect(_s.phase=="interior","repair without power does not restore cabin air");
    _s.player.x=490;_s.player.y=210;rh_interact(_s);rh_frames(_s,240,_none);rh_expect(_s.phase=="handover" && _s.air==100,"routing power to air greets the crew");
    rh_choose_story(_s,"continue");_s.player.x=850;_s.player.y=430;rh_interact(_s);rh_expect(_s.chapterRequested,"handover hatch requests the greenhouse chapter");
    var _copy=rh_retry(_s);rh_expect(_copy.phase=="handover" && _copy.mission.resources.water==68,"safe retry keeps mission resources and crew story");
    show_debug_message("MISSION TEST PASS: off-course flight, story/pause, safe landing, collisions, carry, filter toggle, resource power and handover");
}
