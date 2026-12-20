/// Red Horizon: deliberately forgiving game rules, not spacecraft simulation.
/// Flight x/y are ship bottom center; top-down foot coordinates are floor contact points.
function rh_approach_gates() {
    return [{x:940,y:110,radius:65,label:"Ease left"},{x:1040,y:185,radius:65,label:"Follow the curve"},
        {x:1220,y:265,radius:65,label:"Stay with the glow"},{x:1390,y:345,radius:65,label:"Home ahead"},{x:1390,y:420,radius:60,label:"Choose a pad"}];
}
function rh_flight_config() {
    return {startX:1120,startY:45,steerAcceleration:82,maxSideSpeed:82,steeringDrag:2,
        gravity:9,thrustAcceleration:22,maxDownSpeed:15,maxUpSpeed:25,fuelBurn:1.4,steeringFuelBurn:.18,
        recoveryDelay:8,gateRecoveryDelay:21,reserveAcceleration:110,courseShelf:.55,finalShelf:28};
}
function rh_crew_roster() {
    return [{name:"Jack",role:"Engineer",color:$e6ad83,accent:$bd704c,skin:$d7966c,hair:$713e31,x:688,y:382},
        {name:"Emma",role:"Commander",color:$d6c9ad,accent:$b2a069,skin:$b87651,hair:$332c36,x:884,y:323},
        {name:"Chloe",role:"Botanist",color:$a8c4a2,accent:$5e9278,skin:$915b46,hair:$302b37,x:865,y:430},
        {name:"Noah",role:"Scientist",color:$a9c9d0,accent:$658caa,skin:$e0af83,hair:$4f3d42,x:640,y:281}];
}
function rh_new(_options={}) {
    return {
        phase: "title", paused: false, messagePriority:false, notes: false, time: 0, phaseTime: 0,
        ship: {x:1120,y:45,vx:18,vy:12,fuel:100,landed:false,fault:false,thrusting:false},
        flight:{gateIndex:0,gatesPassed:0,elapsed:0,assisted:false,completed:false,gateElapsed:0,bestDistance:100000,stalled:0,recovering:false,destination:0},opening:rh_opening_create(),crewVisible:false,
        player: {x:718,y:520,vx:0,vy:0,facing:1,facingY:1,grounded:true,carrying:"",coyote:0,buffer:0},
        camera: {x:720,y:-90},routeChallenge:undefined,stationChallenge:undefined, tasks: {batteryDelivered:false,powerRouted:false,spareCollected:false,spareInstalled:false,airFixed:false},
        power:"lights", air:26, battery:100, batteryX:180, batteryY:400,
        spareX:250,spareY:355,nextChapter:"leak",chapterRequested:false,checkpoint:"descent", saved:"", prompt:undefined, message:"",messageTime:0,
        repair:0, repairJob:"", endingTime:0, endingCard:-1, flare:false, mission:rh_mission_create(_options), story:undefined, storyChoice:0, credits:false, discovery:undefined,discoveryTime:0,journalIndex:-1
    };
}
function rh_message(_s,_text) { _s.message=_text; _s.messageTime=7; }
function rh_save(_s,_name) {
    _s.checkpoint=_name;
    _s.saved="";
    _s.saved=json_stringify(_s);
}
function rh_retry(_s) {
    if (_s.saved == "" || _s.phase=="complete") { var _fresh=rh_new({difficulty:_s.mission.settings.difficulty,seed:_s.mission.seed}); rh_start(_fresh); return _fresh; }
    var _copy=json_parse(_s.saved);
    for(var _i=0;_i<array_length(_s.mission.discoveries);++_i)if(!array_contains(_copy.mission.discoveries,_s.mission.discoveries[_i]))array_push(_copy.mission.discoveries,_s.mission.discoveries[_i]);
    rh_narrative_merge(_copy.mission.narrative,_s.mission.narrative);
    if(variable_struct_exists(_s,"leak") && variable_struct_exists(_copy,"leak")) {
        for(var _i=0;_i<array_length(_s.leak.discoveries);++_i)if(!array_contains(_copy.leak.discoveries,_s.leak.discoveries[_i]))array_push(_copy.leak.discoveries,_s.leak.discoveries[_i]);
        if(variable_struct_exists(_copy.leak,"readDiscoveries") && variable_struct_exists(_s.leak,"readDiscoveries")) {
            for(var _i=0;_i<array_length(_s.leak.readDiscoveries);++_i)if(!array_contains(_copy.leak.readDiscoveries,_s.leak.readDiscoveries[_i]))array_push(_copy.leak.readDiscoveries,_s.leak.readDiscoveries[_i]);
            _copy.leak.mistakes=max(_copy.leak.mistakes,_s.leak.mistakes);
            leak_demo_restore_reading(_copy.leak);_copy.leak.audioSerial=0;_copy.leak.lastSound="";
        }
    }
    _copy.saved=_s.saved; _copy.paused=false;_copy.stationChallenge=undefined;
    _copy.mission.stageAttempts=json_parse(json_stringify(_s.mission.stageAttempts));_copy.mission.stageResults=json_parse(json_stringify(_s.mission.stageResults));rh_stage_start(_copy,_copy.phase,true);
    if(_copy.phase=="leak" && variable_struct_exists(_copy.leak,"mistakes"))variable_struct_get(_copy.mission.stageStats,"leak").mistakes=_copy.leak.mistakes;
    _copy.player.vx=0; _copy.player.vy=0; _copy.player.buffer=0;
    rh_message(_copy,"Ready. Try again.");
    return _copy;
}
function rh_start(_s) {
    if (_s.phase != "title") return;
    _s.phase="descent"; _s.phaseTime=0;rh_stage_start(_s,"descent");
    rh_story(_s,"arrival","Emma / Commander","The storm is hiding our new home. Jack, keep the lights on. We are coming in.",[rh_choice("begin","I have the controls","A / D steers. Tap Space to lift. Reserve thrusters help if you lose the path.")]);
    rh_save(_s,"descent");
}
function rh_near(_s,_x,_y,_distance=65) {
    return point_distance(_s.player.x,_s.player.y,_x,_y)<=_distance;
}
function rh_prompt(_s) {
    _s.prompt=undefined;
    if (_s.paused || !is_undefined(_s.story)) return;
    var _p=_s.player;
    if (_s.phase=="surface") {
        if (!_s.tasks.batteryDelivered && rh_near(_s,760,350) && _p.carrying=="battery")
            _s.prompt={key:"E",label:"CONNECT BATTERY",x:760,y:302};
        else if (_s.tasks.batteryDelivered && rh_near(_s,800,265))
            _s.prompt={key:"E",label:"ENTER AIRLOCK",x:800,y:215};
        else if (_p.carrying=="battery")
            _s.prompt={key:"E",label:"SET DOWN",x:_p.x,y:_p.y-86};
        else if (!_s.tasks.batteryDelivered && rh_near(_s,_s.batteryX,_s.batteryY))
            _s.prompt={key:"E",label:"CARRY BATTERY",x:_s.batteryX,y:_s.batteryY-72};
    } else if (_s.phase=="interior") {
        if (rh_near(_s,490,210))
            _s.prompt={key:"E",label:(_s.power=="lights" ? "POWER TO AIR" : "POWER TO LIGHTS"),x:490,y:160};
        else if (!_s.tasks.spareInstalled && _p.carrying=="" && rh_near(_s,_s.spareX,_s.spareY))
            _s.prompt={key:"E",label:"TAKE AIR SPARE",x:_s.spareX,y:_s.spareY-75};
        else if (!_s.tasks.airFixed && rh_near(_s,750,350)) {
            if (_p.carrying=="spare") _s.prompt={key:"E",label:"FIT AIR SPARE",x:750,y:295};
            else if (_s.tasks.spareInstalled) _s.prompt={key:"E",label:(_s.repairJob!="" ? "STOP REPAIR" : "START REPAIR"),x:750,y:295};
        } else if (_p.carrying=="spare") _s.prompt={key:"E",label:"SET DOWN",x:_p.x,y:_p.y-86};
    } else if (_s.phase=="handover" && rh_near(_s,850,430)) {
        _s.prompt={key:"E",label:"NEXT ROOM",x:835,y:384};
    }
}
function rh_interact(_s) {
    if (_s.paused || !is_undefined(_s.story)) return false;
    var _p=_s.player;
    if (_s.phase=="surface") {
        if (!_s.tasks.batteryDelivered && _p.carrying=="battery" && rh_near(_s,760,350)) {
            return rh_station_begin(_s,"battery","cables",{title:"Bring the airlock back"});
        }
        if (_s.tasks.batteryDelivered && rh_near(_s,800,265)) {
            rh_record_stage(_s,"surface");_s.phase="interior"; _s.phaseTime=0;rh_stage_start(_s,"interior"); _p.x=150; _p.y=390;
            _p.vx=0; _p.vy=0; _p.grounded=true;
            rh_story(_s,"cabin","Jack / Engineer","The air cleaner needs its replacement filter. Lights and air share one circuit. Which job needs power first?",[rh_choice("continue","Look around","The floor strips stay lit when air has power.")]); rh_save(_s,"cabin"); return true;
        }
        if (_p.carrying=="battery") {
            rh_drop(_s,"battery"); return true;
        }
        if (!_s.tasks.batteryDelivered && rh_near(_s,_s.batteryX,_s.batteryY)) {
            _p.carrying="battery"; rh_message(_s,"Carry it to the habitat socket."); return true;
        }
    } else if (_s.phase=="interior") {
        if (rh_near(_s,490,210)) {
            _s.power=(_s.power=="lights" ? "air" : "lights");
            _s.tasks.powerRouted=(_s.power=="air");
            rh_message(_s,_s.power=="air" ? "Air has power. Emergency strips stay lit." : "Walking lights on. Air waits for power.");
            rh_save(_s,"power"); return true;
        }
        if (!_s.tasks.spareInstalled && _p.carrying=="" && rh_near(_s,_s.spareX,_s.spareY)) {
            _s.tasks.spareCollected=true; _p.carrying="spare"; return true;
        }
        if (_p.carrying=="spare" && rh_near(_s,750,350)) {
            _p.carrying=""; _s.tasks.spareInstalled=true;
            rh_message(_s,"Fit the three catches.");rh_save(_s,"spare fitted");rh_station_begin(_s,"airfilter","filter",{title:"Give our home clean air"});return true;
        }
        if (_s.tasks.spareInstalled && !_s.tasks.airFixed && rh_near(_s,750,350,82))return rh_station_begin(_s,"airfilter","filter",{title:"Give our home clean air"});
        if (_p.carrying=="spare") { rh_drop(_s,"spare"); return true; }
    }
    if (_s.phase=="handover" && rh_near(_s,850,430)) {
        _s.chapterRequested=true;
        rh_message(_s,"Chloe needs your help in the greenhouse.");
        return true;
    }
    return false;
}
function rh_drop(_s,_name) {
    var _p=_s.player; var _inside=(_s.phase!="surface");
    var _x=clamp(_p.x+(_p.facingY==0 ? _p.facing*30 : 0),_inside ? 105 : 55,_inside ? 865 : 905);
    var _y=clamp(_p.y+_p.facingY*30,_inside ? 160 : 165,_inside ? 465 : 485);
    var _blocks=(_inside ? [{x:360,y:235,w:80,h:70},{x:620,y:235,w:100,h:50}] : [{x:350,y:320,w:90,h:60},{x:500,y:210,w:80,h:55}]);
    for (var _i=0; _i<array_length(_blocks); ++_i) {
        var _b=_blocks[_i];
        if (_x>_b.x-10 && _x<_b.x+_b.w+10 && _y>_b.y-10 && _y<_b.y+_b.h+10) { _x=_p.x; _y=_p.y; }
    }
    if (_name=="battery") { _s.batteryX=_x; _s.batteryY=_y; }
    else { _s.spareX=_x; _s.spareY=_y; }
    _p.carrying="";
}
function rh_land(_s,_pad) {
    if(_s.phase!="descent" || _s.flight.gatesPassed<array_length(rh_approach_gates()))return;
    _s.ship.y=520; _s.ship.vx=0; _s.ship.vy=0; _s.ship.landed=true; _s.ship.thrusting=false;
    _s.flight.completed=true;rh_record_stage(_s,"descent");_s.phase="surface"; _s.phaseTime=0;rh_stage_start(_s,"surface");_s.flight.recovering=false;_s.crewVisible=true;_s.flare=false;
    // Every soil touchdown enters a safe top-down spawn nearest its pad.
    _s.player.x=(_pad==1850 ? 600 : 150); _s.player.y=400;
    _s.player.vx=0; _s.player.vy=0; _s.player.grounded=true;
    _s.batteryX=_s.player.x+30; _s.batteryY=400;
    _s.camera.x=0; _s.camera.y=0;
    var _shipX=_s.ship.x;
    _s.landingPad="soil";
    if(abs(_shipX-650)<180)_s.landingPad="backup";
    else if(abs(_shipX-1850)<180)_s.landingPad="habitat";
    if (_s.landingPad=="backup") _s.mission.resources.spareParts+=2;
    if (_s.landingPad=="habitat") _s.mission.resources.battery=100;
    if(_s.landingPad=="backup")rh_flag_set(_s,"depotLanding");
    if(_s.landingPad=="habitat")rh_flag_set(_s,"habitatLanding");
    rh_story(_s,"landing","Jack / Engineer","Welcome to Mars! I am Jack, the engineer. Emma, Chloe and Noah are readying our home. Carry the battery to the airlock cable.",[rh_choice("continue","Let us bring the battery","WASD moves. Press E once to pick up or use.")]);
    rh_chapter_story(_s,"landing");rh_science_earn(_s,"landing");
    rh_save(_s,"surface");
}
/// Same invented guided-flight rules as browser APPROACH_GATES / FLIGHT_CONFIG.
function rh_flight_tick(_s,_dt,_input) {
    var _ship=_s.ship,_f=_s.flight,_cfg=rh_flight_config(),_gates=rh_approach_gates();
    var _rules=rh_difficulty_rules(_s.mission.settings.difficulty).flight;_cfg.recoveryDelay=_rules.recoveryDelay;_cfg.gateRecoveryDelay=_rules.gateRecoveryDelay;
    var _gate=rh_flight_gate(_s);
    var _nearest=abs(_ship.x-650)<abs(_ship.x-1850)?650:1850;
    var _target=is_undefined(_gate)?{x:_f.destination==0?_nearest:_f.destination,y:520}:_gate;
    _f.elapsed+=_dt;_f.gateElapsed+=_dt;_f.stalled+=_dt;
    var _distance=point_distance(_ship.x,_ship.y,_target.x,_target.y);
    if(_distance<_f.bestDistance-8){_f.bestDistance=_distance;_f.stalled=0;}
    if(_ship.fuel<=0 || _f.stalled>=_cfg.recoveryDelay || _f.gateElapsed>=_cfg.gateRecoveryDelay) {
        if(!_f.recovering){_f.recovering=true;_f.assisted=true;if(is_undefined(_gate))_f.destination=_target.x;}
    }
    _ship.fault=_s.phaseTime>=5.8 && _s.phaseTime<7;
    _ship.thrusting=_input.thrust && _ship.fuel>0;
    var _side=real(_input.right)-real(_input.left),_throttle=_ship.thrusting?(_ship.fault?.4:1):0;
    if(_f.recovering) {
        var _vx=clamp((_target.x-_ship.x)*1.1,-_cfg.maxSideSpeed,_cfg.maxSideSpeed);
        var _targetY=is_undefined(_gate)?_target.y+20:_target.y;
        var _vy=clamp((_targetY-_ship.y)*.8,-_cfg.maxUpSpeed,_cfg.maxDownSpeed),_change=_cfg.reserveAcceleration*_dt;
        _ship.vx+=clamp(_vx-_ship.vx,-_change,_change);_ship.vy+=clamp(_vy-_ship.vy,-_change,_change);
    }else {
        _ship.vx+=_side*_cfg.steerAcceleration*_dt;if(_side==0)_ship.vx*=exp(-_dt*_cfg.steeringDrag);
        _ship.vx+=_s.opening.gust*_rules.gustMultiplier*_dt;
        _ship.vy+=(_cfg.gravity-_throttle*_cfg.thrustAcceleration)*_dt;
    }
    _ship.vx=clamp(_ship.vx,-_cfg.maxSideSpeed,_cfg.maxSideSpeed);_ship.vy=clamp(_ship.vy,-_cfg.maxUpSpeed,_cfg.maxDownSpeed);
    _ship.fuel=max(0,_ship.fuel-((_ship.thrusting?_cfg.fuelBurn:0)+abs(_side)*_cfg.steeringFuelBurn)*_dt);_s.flare=_f.recovering;
    _ship.x=clamp(_ship.x+_ship.vx*_dt,110,2080);_ship.y+=_ship.vy*_dt;
    if(_ship.y<35){_ship.y=35;_ship.vy=max(0,_ship.vy);}
    if(!is_undefined(_gate)) {
        var _shelf=_gate.y+_gate.radius*_cfg.courseShelf;
        if(_ship.y>_shelf){_ship.y=_shelf;_ship.vy=min(0,_ship.vy);}
        if(point_distance(_ship.x,_ship.y,_gate.x,_gate.y)<=_gate.radius) {
            _f.gateIndex++;_f.gatesPassed++;_f.gateElapsed=0;_f.bestDistance=100000;_f.stalled=0;_f.recovering=false;
        }
    }else {
        var _overPad=abs(_ship.x-650)<180 || abs(_ship.x-1850)<180;
        if(!_overPad && _ship.y>520-_cfg.finalShelf){_ship.y=520-_cfg.finalShelf;_ship.vy=min(0,_ship.vy);}
    }
    var _landing=is_undefined(_gate) && _ship.y>=520,_previousCue=_s.opening.cueSerial;
    rh_opening_update(_s.opening,_dt,{elapsed:_f.elapsed,gateIndex:_f.gateIndex,completed:_landing,recovering:_f.recovering,fault:_ship.fault,y:_ship.y,vx:_ship.vx,throttle:_throttle,steer:_side});
    if(_s.opening.cueSerial!=_previousCue && !_landing){rh_message(_s,_s.opening.cue.speaker+": "+_s.opening.cue.text);_s.messageTime=_s.opening.cue.duration;}
    if(_landing)rh_land(_s,_nearest);
}
function rh_tick_model(_s,_dt,_input) {
    if (_s.paused || !is_undefined(_s.story) || _s.phase=="title" || !pocket_finite(_dt)) return;
    var _d=clamp(_dt,0,.05);
    if (_d<=0) return;
    if(_s.phase=="descent") {
        var _remaining=_d;
        while(_remaining>.000001 && _s.phase=="descent") {
            var _step=min(_remaining,1/120);_remaining-=_step;
            _s.time+=_step;_s.phaseTime+=_step;_s.messageTime=max(0,_s.messageTime-_step);rh_flight_tick(_s,_step,_input);
        }
        _s.camera.x=lerp(_s.camera.x,clamp(_s.ship.x-400,0,2240),1-exp(-_d*6));
        _s.camera.y=lerp(_s.camera.y,clamp(_s.ship.y-150,-90,80),1-exp(-_d*6));return;
    }
    _s.time+=_d; _s.phaseTime+=_d;
    _s.messageTime=max(0,_s.messageTime-_d);
    if (_s.phase=="complete") { _s.endingTime+=_d; return; }
    var _p=_s.player;
    var _ax=real(_input.right)-real(_input.left);
    var _ay=real(_input.down)-real(_input.up);
    var _length=sqrt(_ax*_ax+_ay*_ay);
    if (_length>0) { _ax/=_length; _ay/=_length; }
    var _speed=(_p.carrying=="" ? 150 : 128);
    _p.vx=_ax*_speed; _p.vy=_ay*_speed;
    if (_ax!=0) _p.facing=sign(_ax);
    if (_ax!=0 || _ay!=0) _p.facingY=sign(_ay);
    var _inside=(_s.phase=="interior" || _s.phase=="handover");
    var _blocks=(_inside ? [{x:360,y:235,w:80,h:70},{x:620,y:235,w:100,h:50}] : [{x:350,y:320,w:90,h:60},{x:500,y:210,w:80,h:55}]);
    var _oldX=_p.x;
    _p.x=clamp(_p.x+_p.vx*_d,_inside ? 102 : 52,_inside ? 868 : 908);
    for (var _i=0; _i<array_length(_blocks); ++_i) {
        var _b=_blocks[_i];
        if (_p.x+12>_b.x && _p.x-12<_b.x+_b.w && _p.y+12>_b.y && _p.y-12<_b.y+_b.h) {
            _p.x=(_oldX<_b.x ? _b.x-12 : _b.x+_b.w+12); _p.vx=0;
        }
    }
    var _oldY=_p.y;
    _p.y=clamp(_p.y+_p.vy*_d,_inside ? 157 : 162,_inside ? 468 : 488);
    for (var _j=0; _j<array_length(_blocks); ++_j) {
        var _b=_blocks[_j];
        if (_p.x+12>_b.x && _p.x-12<_b.x+_b.w && _p.y+12>_b.y && _p.y-12<_b.y+_b.h) {
            _p.y=(_oldY<_b.y ? _b.y-12 : _b.y+_b.h+12); _p.vy=0;
        }
    }
    if (_p.carrying=="battery") { _s.batteryX=_p.x+_p.facing*23; _s.batteryY=_p.y; }
    if (_input.interact) rh_interact(_s);
    if(is_struct(_s.stationChallenge))return;
    if (_s.repairJob!="" && !rh_near(_s,750,350,82)) _s.repairJob="";
    if (_s.phase=="interior" && _s.tasks.airFixed && _s.power=="air") {
        _s.air=min(100,_s.air+24*_d);
        if (_s.air>=100) {
            rh_record_stage(_s,"interior");_s.phase="handover"; _s.phaseTime=0;rh_stage_start(_s,"handover"); _s.endingTime=0;
            rh_story(_s,"handover","Emma / Commander","That hum sounds like home. A dust warning just came in. The visiting crew needs our help before they can leave.",[rh_choice("continue","We will help together","Meet Chloe at the next hatch.")]);
            rh_chapter_story(_s,"handover");
            rh_save(_s,"handover");
        }
    }
    if (_s.phase=="handover") _s.endingTime+=_d;
    if(is_undefined(_s.story) && ((_s.phase=="surface" && _s.tasks.batteryDelivered && rh_near(_s,800,265)) || (_s.phase=="handover" && rh_near(_s,850,430))))rh_interact(_s);
    _s.camera.x=0; _s.camera.y=0;
    rh_prompt(_s);
}
