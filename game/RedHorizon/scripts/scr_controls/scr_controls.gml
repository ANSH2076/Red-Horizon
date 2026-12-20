/// Invented game profiles. Normal retains the approved balance; rescue is available in every mode.
function rh_difficulty_rules(_id="normal"){
    static _profiles=undefined;if(is_undefined(_profiles))_profiles=rh_config("difficulty.json");
    if(!is_string(_id) || !variable_struct_exists(_profiles,_id))_id="normal";
    return variable_struct_get(_profiles,_id);
}
function rh_mission_seed(_seed=undefined){
    if(!is_undefined(_seed)){
        if(!(is_real(_seed) || is_int64(_seed)) || is_nan(_seed) || is_infinity(_seed))throw "A mission seed must be a finite number.";
        var _whole=sign(_seed)*floor(abs(_seed));return int64(((_whole mod 4294967296)+4294967296) mod 4294967296);
    }
    static _last=-1,_lastEntropy=-1;var _raw=int64(get_timer()) & $ffffffff,_fresh=_raw;
    if(_raw==_lastEntropy)_fresh=(_last*1664525+1013904223) mod 4294967296;
    if(_fresh==_last)_fresh=(_fresh*1664525+1013904223) mod 4294967296;_lastEntropy=_raw;_last=_fresh;return _fresh;
}
function rh_chapter_seed(_seed,_chapter){
    var _n=rh_mission_seed(_seed);if(!is_string(_chapter) || string_length(_chapter)==0)throw "A chapter seed needs a chapter name.";
    for(var _i=1;_i<=string_length(_chapter);++_i)_n=((_n ^ ord(string_char_at(_chapter,_i)))*1664525+1013904223) mod 4294967296;
    return _n;
}
function rh_flight_gate(_s,_index=undefined){
    if(is_undefined(_index))_index=_s.flight.gateIndex;var _gates=rh_approach_gates();
    if(_index<0 || _index>=array_length(_gates))return undefined;
    var _gate=_gates[_index];_gate.radius*=rh_difficulty_rules(_s.mission.settings.difficulty).flight.gateRadiusMultiplier;return _gate;
}
function rh_hints_visible(_s){return _s.mission.settings.hints || array_contains(["title","descent","surface","interior","handover"],_s.phase);}
function rh_stage_decision(_phase){switch(_phase){case "circuit":return "circuit-evidence";case "garden":return "plant-comparison";case "return":return "return-plan";}return "";}
function rh_stage_start(_s,_phase,_retry=false){
    var _m=_s.mission,_id=rh_stage_decision(_phase),_mistakes=0;
    if(_id!="" && variable_struct_exists(_m.narrative.decisions,_id))_mistakes=variable_struct_get(_m.narrative.decisions,_id).mistakes;
    variable_struct_set(_m.stageStats,_phase,{mistakes:0,decisionMistakesAtStart:_mistakes});
    var _attempt=variable_struct_exists(_m.stageAttempts,_phase)?variable_struct_get(_m.stageAttempts,_phase):0;variable_struct_set(_m.stageAttempts,_phase,_attempt+real(_retry || _attempt==0));
}
function rh_stage_mistake(_s){if(variable_struct_exists(_s.mission.stageStats,_s.phase))variable_struct_get(_s.mission.stageStats,_s.phase).mistakes++;}
function rh_stage_clean(_s,_phase,_rules){
    var _limit=_rules.perfection.maxDecisionMistakes;if(is_undefined(_limit))return true;
    var _id=rh_stage_decision(_phase),_mistakes=0;
    if(_id!=""){
        if(!rh_narrative_resolved(_s,_id))return false;
        _mistakes=variable_struct_get(_s.mission.narrative.decisions,_id).mistakes;
    }
    if(variable_struct_exists(_s.mission.stageStats,_phase)){var _stats=variable_struct_get(_s.mission.stageStats,_phase);_mistakes=max(0,_mistakes-_stats.decisionMistakesAtStart)+_stats.mistakes;}
    return _mistakes<=_limit;
}
function rh_grade_stage(_s,_phase){
    var _rules=rh_difficulty_rules(_s.mission.settings.difficulty),_p=_rules.perfection,_complete=false,_perfect=false,_c=variable_struct_exists(_s,"chapter")?_s.chapter:{};
    switch(_phase){
        case "descent":_complete=_s.flight.completed;_perfect=_s.flight.gatesPassed>=5 && (!_p.requireUnassistedLanding || !_s.flight.assisted) && _s.ship.fuel>=_p.minimumLandingFuel;break;
        case "surface":_complete=_s.tasks.batteryDelivered;_perfect=_complete;break;
        case "interior":case "handover":_complete=_s.tasks.airFixed && _s.air>=99.9;_perfect=_complete;break;
        case "greenhouse":_complete=rh_flag(_s,"stage04Accepted");_perfect=!rh_flag(_s,"greenhouseDamaged");break;
        case "circuit":_complete=_c.fixed || rh_flag(_s,"inverterFixed") || rh_flag(_s,"inverterBypassed");_perfect=_p.requireInverterReplacement?rh_flag(_s,"inverterFixed"):_complete;break;
        case "leak":_complete=rh_flag(_s,"habitatSafe") || _s.leak.phase=="complete";_perfect=_s.leak.allStable && _s.leak.oxygenRestored && _s.leak.heatRestored;break;
        case "solar":_complete=(variable_struct_exists(_c,"complete") && _c.complete) || rh_flag(_s,"stage06Complete");_perfect=_c.efficiency>=max(60,_p.minimumSolarEfficiency) && _c.outcome!="rescue";break;
        case "radiation":_complete=rh_flag(_s,"radiationMissionComplete");_perfect=rh_flag(_s,"radiationCrewGathered") && rh_flag(_s,"radiationVentilationKept") && rh_flag(_s,"radiationAlertResolved");break;
        case "ice":_complete=_c.complete || rh_flag(_s,"shipSupplied");_perfect=rh_flag(_s,"crewWaterReserved") && rh_flag(_s,"shipOxygenReady") && _c.crewReserve>=3-.00000001 && _c.resources.oxygen>=8-.00000001;break;
        case "garden":_complete=_c.planted && _c.fed && _c.health;_perfect=rh_flag(_s,"cropExpanded") && (_p.requireFreshMeal?rh_flag(_s,"freshMeal"):(rh_flag(_s,"freshMeal") || rh_flag(_s,"packedMeal")));break;
        case "comms":_complete=_c.reply || rh_flag(_s,"reportReceived");_perfect=rh_flag(_s,"donkiArchiveRead");break;
        case "explore":_complete=_c.complete || rh_flag(_s,"explorationComplete");_perfect=rh_flag(_s,"sampleCollected") && rh_flag(_s,"sampleSealed") && rh_flag(_s,"contaminationCleaned") && (!_p.requireLongSurvey || rh_flag(_s,"exploreLongRoute"));break;
        case "return":_complete=rh_flag(_s,"returnedToEarth") || _c.complete;_perfect=rh_flag(_s,"returnWeatherCleared") && rh_flag(_s,"returnCrewReady") && rh_flag(_s,"returnSuppliesReady") && rh_flag(_s,"returnLaunched") && (!rh_flag(_s,"sampleCollected") || rh_flag(_s,"sampleSealed") || rh_flag(_s,"returnSampleContained"));break;
    }
    if(!_complete)return 1;return _perfect && rh_stage_clean(_s,_phase,_rules)?3:2;
}
function rh_record_stage(_s,_phase){
    if(_phase=="title" || _phase=="complete")return;
    var _stars=rh_grade_stage(_s,_phase);if(_stars<2)return;
    if(variable_struct_exists(_s.mission.stageResults,_phase) && variable_struct_get(_s.mission.stageResults,_phase).stars>_stars)return;
    var _attempts=variable_struct_exists(_s.mission.stageAttempts,_phase)?variable_struct_get(_s.mission.stageAttempts,_phase):1;
    variable_struct_set(_s.mission.stageResults,_phase,{stars:_stars,attempts:_attempts,difficulty:_s.mission.settings.difficulty});
}
function rh_mission_stars(_s){
    var _legacy=1+real(rh_flag(_s,"sampleSealed") && rh_flag(_s,"contaminationCleaned"))+real(!rh_flag(_s,"greenhouseDamaged") && !rh_flag(_s,"powerShortage"));
    if(_s.mission.settings.difficulty=="normal")return _legacy;if(!rh_flag(_s,"returnedToEarth"))return 1;
    var _phases=["descent","greenhouse","circuit","leak","solar","radiation","ice","garden","comms","explore","return"],_perfect=_legacy==3;
    for(var _i=0;_i<array_length(_phases);++_i){if(!variable_struct_exists(_s.mission.stageResults,_phases[_i]))return 1;var _result=variable_struct_get(_s.mission.stageResults,_phases[_i]);if(_result.difficulty!=_s.mission.settings.difficulty || _result.stars<2)return 1;if(_result.stars!=3)_perfect=false;}
    return _perfect?3:2;
}
function rh_terrain_random(_rng){_rng.n=(_rng.n*1664525+1013904223) mod 4294967296;return _rng.n/4294967296;}
function rh_terrain_integer(_rng,_lo,_hi){return _lo+floor(rh_terrain_random(_rng)*(_hi-_lo+1));}
function rh_terrain_overlaps(_a,_b){return abs(_a.x-_b.x)<_a.rx+_b.rx+8 && abs(_a.y-_b.y)<_a.ry+_b.ry+8;}
function rh_terrain_fits(_p,_others){
    if(rh_terrain_overlaps(_p,{x:480,y:212,rx:40,ry:32}))return false;
    for(var _i=0;_i<array_length(_others);++_i)if(rh_terrain_overlaps(_p,_others[_i]))return false;return true;
}
function rh_terrain_place(_rng,_shape,_xRange,_yRange,_others){
    var _loX=max(_xRange[0],40+_shape.rx+8),_hiX=min(_xRange[1],920-_shape.rx-8);
    var _loY=max(_yRange[0],180+_shape.ry+8),_hiY=min(_yRange[1],474-_shape.ry-8);
    repeat(96){_shape.x=rh_terrain_integer(_rng,_loX,_hiX);_shape.y=rh_terrain_integer(_rng,_loY,_hiY);if(rh_terrain_fits(_shape,_others))return _shape;}
    for(var _y=_loY;_y<=_hiY;_y+=4)for(var _x=_loX;_x<=_hiX;_x+=4){_shape.x=_x;_shape.y=_y;if(rh_terrain_fits(_shape,_others))return _shape;}
    throw "No clear position for the authored ice terrain.";
}
function rh_terrain_configure(_chapter,_seed,_difficulty){
    var _d=_chapter.driller;
    if(variable_struct_exists(_d,"terrain") || _d.attempt!=1 || _d.time!=0 || _d.budget!=200 || _d.scansRemaining!=1 || _d.collected!=0 || _d.activeBore!=-1 || array_length(_d.nodes)!=1 || array_length(_d.pipes)!=0 || array_length(_d.notes)!=0 || array_length(_d.scans)!=0 || _d.exitRequested || _d.accepted)return _chapter;
    for(var _i=0;_i<array_length(_d.pockets);++_i){var _p=_d.pockets[_i];if(_p.known || _p.connected || _p.remaining!=_p.capacity)return _chapter;}
    var _rules=rh_difficulty_rules(_difficulty),_rng={n:rh_mission_seed(_seed)},_pockets=[],_rocks=[];
    var _columns=[[105,285],[355,615],[700,860]],_specs=[["shallow-west",32,23,1.6],["shallow-mid",38,25,2.4],["shallow-east",34,23,1.4],["deep-west",51,29,4],["deep-mid",52,29,4.5],["deep-east",43,28,3.2]];
    for(var _i=0;_i<array_length(_specs);++_i){var _spec=_specs[_i];
        var _rx=max(12,floor(_spec[1]*(.8+.4*rh_terrain_random(_rng))*_rules.ice.pocketScale+.5));
        var _ry=max(8,floor(_spec[2]*(.8+.4*rh_terrain_random(_rng))*_rules.ice.pocketScale+.5));
        var _shape={id:_spec[0],rx:_rx,ry:_ry,capacity:_spec[3],remaining:_spec[3],known:false,connected:false};
        var _depths=_i<3?[234,310]:[366,430];_depths[0]+=_rules.ice.depthBias;_depths[1]+=_rules.ice.depthBias;
        array_push(_pockets,rh_terrain_place(_rng,_shape,_columns[_i mod 3],_depths,_pockets));
    }
    for(var _i=0;_i<_rules.ice.rockCount;++_i){var _names=["west-rock","mid-rock","east-rock"],_id=_i<3?_names[_i]:"rock-"+string(_i+1);
        var _rockRx=rh_terrain_integer(_rng,26,48);var _rockRy=rh_terrain_integer(_rng,18,30);
        var _shape={id:_id,rx:_rockRx,ry:_rockRy,known:false},_bias=floor(_rules.ice.depthBias*.3);
        var _others=array_concat(_pockets,_rocks);array_push(_rocks,rh_terrain_place(_rng,_shape,[40,920],[235+_bias,430+_bias],_others));
    }
    _d.seed=rh_mission_seed(_seed);_d.pockets=_pockets;_d.rocks=_rocks;_d.terrain={version:1,seed:_d.seed,difficulty:_rules.id};return _chapter;
}
