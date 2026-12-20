/// Full campaign integration. Resource numbers are fictional game balance.
/// Stage 4/6 costs and geometry come from the members' included JSON configs.
function rh_mission_create(_options={}) {
    var _difficulty=variable_struct_exists(_options,"difficulty")?_options.difficulty:"normal",_rules=rh_difficulty_rules(_difficulty);
    var _seed=rh_mission_seed(variable_struct_exists(_options,"seed")?_options.seed:undefined);
    return {resources:json_parse(json_stringify(_rules.entrySupplies)),settings:{difficulty:_rules.id,hints:false},seed:_seed,stageResults:{},stageStats:{},stageAttempts:{},routeRestarts:{},flags:{},history:[],discoveries:[],narrative:rh_narrative_create()};
}
function rh_config(_name) {
    var _file=file_text_open_read(_name),_json="";
    while (!file_text_eof(_file)) { _json+=file_text_read_string(_file); file_text_readln(_file); }
    file_text_close(_file); return json_parse(_json);
}
function rh_flag(_s,_name) { return variable_struct_exists(_s.mission.flags,_name) && variable_struct_get(_s.mission.flags,_name); }
function rh_flag_set(_s,_name,_value=true) { variable_struct_set(_s.mission.flags,_name,_value); }
function rh_afford(_s,_cost) {
    var _keys=variable_struct_get_names(_cost),_r=_s.mission.resources;
    for(var _i=0;_i<array_length(_keys);++_i) if(variable_struct_get(_r,_keys[_i])<variable_struct_get(_cost,_keys[_i]))return false;
    return true;
}
function rh_pay(_s,_cost) {
    if(!rh_afford(_s,_cost))return false;
    var _keys=variable_struct_get_names(_cost),_r=_s.mission.resources;
    for(var _i=0;_i<array_length(_keys);++_i)variable_struct_set(_r,_keys[_i],variable_struct_get(_r,_keys[_i])-variable_struct_get(_cost,_keys[_i]));
    return true;
}
function rh_effect(_s,_effect) {
    var _keys=variable_struct_get_names(_effect),_r=_s.mission.resources;
    for(var _i=0;_i<array_length(_keys);++_i)variable_struct_set(_r,_keys[_i],clamp(variable_struct_get(_r,_keys[_i])+variable_struct_get(_effect,_keys[_i]),0,100));
}
function rh_choice(_id,_label,_detail="",_disabled=false) { return {id:_id,label:_label,detail:_detail,disabled:_disabled}; }
function rh_story(_s,_id,_speaker,_text,_choices=undefined) {
    if(is_undefined(_choices))_choices=[rh_choice("continue","Ready")];
    _s.story={id:_id,speaker:_speaker,text:_text,choices:_choices};_s.storyChoice=0;_s.prompt=undefined;
}
function rh_is_campaign(_phase) {
    return array_contains(["greenhouse","circuit","leak","solar","radiation","ice","garden","comms","explore","return","takeoff"],_phase);
}
function rh_stage(_phase) {
    switch(_phase) {
        case "descent":return {number:"1",title:"Wrong turn!",difficulty:0};
        case "surface":return {number:"2",title:"Special delivery",difficulty:0};
        case "interior":return {number:"3",title:"Welcome home?",difficulty:1};
        case "handover":return {number:"3",title:"A new crew",difficulty:0};
        case "greenhouse":return {number:"4",title:"Growing pains",difficulty:1};
        case "circuit":return {number:"4.1",title:"Lights out?",difficulty:1};
        case "leak":return {number:"5",title:"Oxygen!!!",difficulty:2};
        case "solar":return {number:"6",title:"A little sunshine",difficulty:1};
        case "radiation":return {number:"6.1",title:"Everyone inside",difficulty:1};
        case "ice":return {number:"7",title:"Ice to meet you",difficulty:1};
        case "garden":return {number:"7.1",title:"Dinner on Mars",difficulty:0};
        case "comms":return {number:"7.2",title:"Anybody home?",difficulty:1};
        case "explore":return {number:"8",title:"Tiny worlds",difficulty:1};
        case "return":return {number:"9",title:"Homeward bound",difficulty:1};
        default:return {number:"9",title:"See you, Mars!",difficulty:0};
    }
}
function rh_campaign_enter(_s,_phase) {
    if(_s.phase!=_phase){rh_record_stage(_s,_s.phase);rh_science_earn(_s,_s.phase);}
    _s.phase=_phase;_s.phaseTime=0;_s.routeChallenge=undefined;_s.story=undefined;_s.prompt=undefined;_s.message="";_s.messageTime=0;_s.repairJob="";
    _s.player.x=120;_s.player.y=440;_s.player.vx=0;_s.player.vy=0;_s.player.carrying="";_s.camera.x=0;_s.camera.y=0;
    array_push(_s.mission.history,_phase);
    switch(_phase) {
        case "greenhouse":
            var _cfg=rh_config("stage04.json");
            _s.chapter={config:_cfg,mode:"briefing",drone:{x:_cfg.drone.start.x,y:_cfg.drone.start.y},found:[false,false,false,false],repaired:[false,false,false,false],diagnosed:false,retries:0,depleted:false};
            rh_flag_set(_s,"dustStormWarning");
            rh_story(_s,"greenhouse:intro","Chloe / Botanist","The storm cracked our greenhouse. Find the gaps, then we will fix them together. Those seedlings are our next dinners.",[rh_choice("begin","Send the drone","WASD moves. E scans nearby.")]);break;
        case "circuit":
            _s.chapter={reading:false,inspection:false,sent:false,wait:0,requiredWaitSeconds:8,reply:false,fixed:false};
            rh_story(_s,"circuit:intro","Jack / Engineer","A circuit keeps tripping. Find two clues, then ask Earth to check our plan.");break;
        case "leak":
            _s.leak=leak_demo_state(rh_chapter_seed(_s.mission.seed,"leak"));
            // Finite emergency cabinet: game balance, granted once on chapter entry.
            _s.leak.entryCache={water:max(0,12-_s.mission.resources.water),battery:max(0,28-_s.mission.resources.battery)};
            _s.leak.water=max(12,_s.mission.resources.water);_s.leak.battery=max(28,_s.mission.resources.battery);_s.leak.oxygen=min(54,_s.mission.resources.oxygen);
            _s.mission.resources.water=_s.leak.water;_s.mission.resources.battery=_s.leak.battery;
            _s.chapter={};_s.leakCheckpoint=_s.leak.checkpoint;
            rh_story(_s,"leak:intro","Emma / Commander","Air and warmth escaped through a hull leak. Seal it first. Oxygen and heat share one power circuit.",[rh_choice("begin","Keep our home safe","E inspects. Fit the patch, hold E for MLI, then operate both machines. The finite emergency cabinet guarantees 12 water and 28 battery on entry.")]);break;
        case "solar":
            var _cfg=rh_config("stage06.json"),_tiles=[];
            for(var _y=0;_y<_cfg.grid.rows;++_y)for(var _x=0;_x<_cfg.grid.columns;++_x) {
                if(abs(_x-_cfg.grid.hatch.x)+abs(_y-_cfg.grid.hatch.y)<=_cfg.grid.tetherTiles && !(_x==_cfg.grid.hatch.x && _y==_cfg.grid.hatch.y))array_push(_tiles,{x:_x,y:_y,progress:0});
            }
            _s.chapter={config:_cfg,mode:"investigate",dust:false,output:false,diagnosed:false,x:_cfg.grid.hatch.x,y:_cfg.grid.hatch.y,tiles:_tiles,clock:0,suit:0,brushing:false,leftHatch:false,efficiency:0,outcome:"",allClear:false,connectors:[],repair:undefined};
            for(var _i=0;_i<array_length(_cfg.hardware.connectors);++_i){var _site=_cfg.hardware.connectors[_i];array_push(_s.chapter.connectors,{id:_site.id,x:_site.x,y:_site.y,targets:_site.targets,repaired:false,matched:[false,false,false]});}
            rh_story(_s,"solar:intro","Jack / Engineer","Dust blocks the panels. More cleaning means more power, but your suit supply decides when to turn back.");break;
        case "ice":
            _s.chapter=ice_create({power:min(32,_s.mission.resources.power),ice:0,water:0,oxygen:0});_s.chapter.lastPower=_s.chapter.resources.power;
            _s.chapter.drillOpen=false;_s.chapter.driller=pocket_create({seed:7,power:_s.chapter.resources.power});_s.chapter.drillCredited=0;
            rh_terrain_configure(_s.chapter,rh_chapter_seed(_s.mission.seed,"ice"),_s.mission.settings.difficulty);
            rh_story(_s,"ice:intro","Noah / Science crew","The return ship has empty water and oxygen containers. Drill ice, make clean water, and save some for drinking.",[rh_choice("begin","Fill the ship supplies","Press E once to start or stop. No rush.")]);break;
        case "radiation":_s.chapter=rh_radiation_create();_s.chapterCheckpoint=_s.chapter.checkpoint;break;
        case "garden":
            _s.chapter={planted:false,fed:false,health:false};
            rh_story(_s,"garden:intro","Chloe / Botanist",rh_flag(_s,"greenhouseDamaged")?"Some gaps remain. Our harvest is smaller. Help with the plants, share dinner, then check on the crew.":"You protected the greenhouse. Help with the plants, share dinner, then check the crew before they travel.");break;
        case "comms":
            _s.chapter={camera:false,tuned:false,sent:false,wait:0,requiredWaitSeconds:9,reply:false,packet:""};
            rh_story(_s,"comms:intro","Earth / Mission Control","Your report arrived scrambled. Check the dish. Real signals take minutes to cross space. We shorten the wait for play.");break;
        case "explore":
            _s.chapter=explore_create(rh_config("stage08.json"),_s.mission.resources,_s.mission.flags);
            _s.player.x=480;_s.player.y=455;_s.chapterCheckpoint=_s.chapter.checkpoint;_s.chapter.needsDroneControls=false;
            rh_story(_s,"explore:intro","Noah / Science crew","Choose a drone route, seal a Martian sample, then keep Earth material out. A longer survey spends more battery for more science.");break;
        case "return":
            rh_flag_set(_s,"powerShortage",rh_flag(_s,"powerShortagePending"));
            _s.chapter=return_create(rh_config("return.json"),_s.mission.resources,_s.mission.flags);
            _s.player.x=480;_s.player.y=455;_s.chapterCheckpoint=_s.chapter.checkpoint;
            rh_story(_s,"return:intro","Emma / Commander","You kept our home alive. Check weather, crew and supplies. The return cache is finite. Then bring everyone home.");break;
        case "takeoff":_s.chapter={};break;
    }
    rh_chapter_story(_s,_phase);rh_stage_start(_s,_phase);rh_save(_s,_phase+":arrival");
}
function rh_native_count(_items) { var _n=0;for(var _i=0;_i<array_length(_items);++_i)if(_items[_i])_n+=1;return _n; }
function rh_greenhouse_menu(_s) {
    var _c=_s.chapter,_choices=[];
    if(_c.mode=="repair") {
        if(!_c.diagnosed && rh_native_count(_c.found)>0)array_push(_choices,rh_choice("diagnose","Follow the clues","Use scans to make a repair plan."));
        if(_c.diagnosed)for(var _i=0;_i<array_length(_c.found);++_i)if(_c.found[_i] && !_c.repaired[_i] && rh_afford(_s,_c.config.damage[_i].cost)) {
            array_push(_choices,rh_choice("repair:"+string(_i),"Help fix "+_c.config.damage[_i].label,"Chloe brings the supplies. Our clues show where to work."));break;
        }
        if(array_length(_choices)==0)array_push(_choices,rh_choice("finish","Check our work together","Any gaps left slow the next harvest."));
    } else if(_c.mode=="result") {
        array_push(_choices,rh_choice("accept","Help the next room",rh_flag(_s,"greenhouseDamaged")?"Fewer plants, but we can continue.":"The plants are protected."));
    }
    if(array_length(_choices)>0)rh_story(_s,"greenhouse:menu","Chloe / Botanist","Let us follow the clues, one repair at a time.",_choices);
}
function rh_greenhouse_finish(_s) {
    _s.chapter.mode="result";rh_flag_set(_s,"greenhouseDamaged",rh_native_count(_s.chapter.repaired)<array_length(_s.chapter.repaired));rh_flag_set(_s,"stage04Complete");
}
function rh_greenhouse_retry(_s) {
    var _c=_s.chapter;
    if(!rh_pay(_s,_c.config.costs.retry))return false;
    _s.mission.resources.battery=_c.config.drone.batteryCapacity;_c.mode="inspection";_c.diagnosed=false;_c.depleted=false;_c.retries++;
    _c.drone={x:_c.config.drone.start.x,y:_c.config.drone.start.y};rh_flag_set(_s,"stage04Complete",false);return true;
}
function rh_solar_tile(_c) {
    for(var _i=0;_i<array_length(_c.tiles);++_i)if(_c.tiles[_i].x==_c.x && _c.tiles[_i].y==_c.y)return _i;
    return -1;
}
function rh_solar_menu(_s) {
    var _c=_s.chapter,_choices=[];
    if(_c.mode=="investigate") {
        if(!_c.dust)array_push(_choices,rh_choice("dust","Look at the panel camera","A brown coat covers the glass."));
        else if(!_c.output)array_push(_choices,rh_choice("output","Check the power trace","Less light reached the cells after the storm."));
        else if(!_c.diagnosed)array_push(_choices,rh_choice("diagnose","Dust is blocking sunlight","Cleaning the glass helps, not the sky."));
        else if(!_c.allClear)array_push(_choices,rh_choice("all-clear","Read the gust all-clear","We stayed inside. The simulated storm has now passed."));
        else if(rh_afford(_s,_c.config.effects.departureCost))array_push(_choices,rh_choice("start","Clip on and go","Follow the tether home when your suit supply gets low."));
        else array_push(_choices,rh_choice("accept","Keep the crew inside","We will use backup power later."));
    } else if(_c.mode=="result") {
        array_push(_choices,rh_choice("accept","Keep this power output",string(round(_c.efficiency))+" percent of panels cleaned."));
    }
    if(array_length(_choices)>0)rh_story(_s,"solar:menu","Jack / Engineer","What do the clues tell us?",_choices);
}
function rh_solar_begin(_s,_retry=false) {
    var _c=_s.chapter,_cost=_retry?{oxygen:20,battery:8}:_c.config.effects.departureCost;if(!_c.allClear)return false;
    if(!rh_pay(_s,_cost))return false;
    _c.mode="active";_c.x=_c.config.grid.hatch.x;_c.y=_c.config.grid.hatch.y;_c.clock=0;_c.suit=_c.config.suit.capacity;_c.brushing=false;_c.leftHatch=false;_c.repair=undefined;return true;
}
function rh_solar_finish(_s,_rescue=false) {
    var _c=_s.chapter,_clean=0;for(var _i=0;_i<array_length(_c.tiles);++_i)if(_c.tiles[_i].progress>=1)_clean+=1;
    var _repaired=0;for(var _i=0;_i<array_length(_c.connectors);++_i)if(_c.connectors[_i].repaired)_repaired++;
    _c.cleaningEfficiency=_clean*100/array_length(_c.tiles);_c.efficiency=max(0,_c.cleaningEfficiency-(array_length(_c.connectors)-_repaired)*_c.config.hardware.unrepairedLossPercent);_c.mode="result";var _poor=_c.efficiency<_c.config.power.shortageBelowPercent || _repaired<array_length(_c.connectors);_c.outcome=_rescue?"rescue":(_poor?"partial":"success");_c.brushing=false;_c.repair=undefined;_c.x=_c.config.grid.hatch.x;_c.y=_c.config.grid.hatch.y;
    rh_flag_set(_s,"powerShortagePending",_poor);rh_flag_set(_s,"stage06PoorCleaning",_poor);rh_flag_set(_s,"stage06Complete");
    if(_rescue){rh_flag_set(_s,"stage06EmergencyReturn");rh_effect(_s,{battery:-_c.config.effects.emergencyCost.battery,power:-_c.config.effects.emergencyCost.power});}
}
function rh_choose_story(_s,_id) {
    if(is_undefined(_s.story))return false;
    var _event=_s.story.id,_choice=undefined;
    for(var _i=0;_i<array_length(_s.story.choices);++_i)if(_s.story.choices[_i].id==_id && !_s.story.choices[_i].disabled)_choice=_s.story.choices[_i];
    if(is_undefined(_choice))return false;
    _s.story=undefined;_s.messageTime=0;
    if(string_pos("narrative:",_event)==1){
        var _decisionId=string_delete(_event,1,10);
        if(rh_narrative_choose(_s,_decisionId,_id)){
            if(_decisionId=="circuit-evidence")rh_story(_s,"circuit:plan","Jack / Engineer","The clues point to the inverter. Ask Earth to confirm?",[rh_choice("confirm","Send the evidence","A second opinion takes time.")]);
            if(_decisionId=="plant-comparison")rh_garden_plant_story(_s);
        }return true;
    }
    if(_event=="arrival" || _event=="landing" || _event=="cabin" || _event=="handover")return true;
    if(string_pos(":intro",_event)>0) {
        if(_s.phase=="greenhouse")_s.chapter.mode="inspection";
        if(_s.phase=="solar")rh_solar_menu(_s);
        return true;
    }
    var _c=_s.chapter,_r=_s.mission.resources;
    if(_event=="greenhouse:menu") {
        if(_id=="diagnose")_c.diagnosed=true;
        else if(string_pos("repair:",_id)==1) {
            rh_station_begin(_s,"greenhouse-repair","seal",{title:"Save Chloe's seedlings",choice:_id});return true;
        } else if(_id=="finish")rh_greenhouse_finish(_s);
        else if(_id=="retry")rh_greenhouse_retry(_s);
        else if(_id=="accept"){rh_flag_set(_s,"stage04Accepted");rh_campaign_enter(_s,"circuit");return true;}
        if(_c.mode!="inspection")rh_greenhouse_menu(_s);return true;
    }
    if(_event=="solar:menu") {
        switch(_id){
            case "dust":_c.dust=true;rh_flag_set(_s,"panelDustClue");break;
            case "output":_c.output=true;rh_flag_set(_s,"panelOutputClue");break;
            case "diagnose":if(_c.dust && _c.output){_c.diagnosed=true;rh_effect(_s,_c.config.effects.diagnosisReward);}break;
            case "all-clear":if(_c.diagnosed){_c.allClear=true;rh_flag_set(_s,"solarEvaAllClear");}break;
            case "start":if(_c.diagnosed && _c.allClear)rh_solar_begin(_s);break;
            case "retry":rh_solar_begin(_s,true);break;
            case "accept":
                if(_c.mode!="result")rh_flag_set(_s,"powerShortagePending");
                _c.complete=true;rh_flag_set(_s,"solarEfficiency",_c.efficiency);_r.power=clamp(_r.power+_c.efficiency*.3,0,100);rh_campaign_enter(_s,"radiation");return true;
        }
        if(_c.mode=="investigate" || _c.mode=="result")rh_solar_menu(_s);return true;
    }
    if(_event=="circuit:plan") {
        if(_id=="confirm"){_c.sent=true;_c.wait=0;rh_message(_s,"Evidence sent. Earth is reading it. No rush.");}
        if(_id=="replace")rh_station_begin(_s,"circuit-replace","inverter",{title:"Reconnect the safe circuit"});
        if(_id=="bypass")rh_station_begin(_s,"circuit-bypass","inverter",{title:"Reconnect the safe circuit"});return true;
    }
    if(_event=="garden:plant") {
        if(_id=="plant")rh_station_begin(_s,"garden-plant","grow",{variant:"grow",title:"A little green on Mars"});
        else if(_id=="ration")rh_station_begin(_s,"garden-ration","meal",{variant:"meal",title:"Prepare the food packs"});return true;
    }
    if(_event=="garden:meal") {rh_station_begin(_s,"garden-meal","meal",{variant:"meal",title:"Nobody eats alone",choice:_id});return true;}
    if(_event=="comms:send") {
        _c.packet=_id;_c.wait=0;
        if(_id=="science"){_r.scienceScore+=5;rh_flag_set(_s,"sciencePriority");}else rh_flag_set(_s,"crewPriority");
        rh_donki_question(_s,false);return true;
    }
    if(_event=="comms:archive") {
        if(_id=="X5.8"){
            _c.sent=true;_c.wait=0;rh_flag_set(_s,"donkiArchiveRead");
            rh_message(_s,"Archive checked. Both reports are on their way. A flare class is not a radiation dose.");
        }else{rh_stage_mistake(_s);rh_donki_question(_s,true);}
        return true;
    }
    return true;
}
function rh_campaign_move(_s,_dt,_input) {
    var _p=_s.player,_ax=real(_input.right)-real(_input.left),_ay=real(_input.down)-real(_input.up),_length=sqrt(_ax*_ax+_ay*_ay);
    if(_length>0){_ax/=_length;_ay/=_length;}_p.vx=_ax*150;_p.vy=_ay*150;
    _p.x=clamp(_p.x+_p.vx*_dt,102,868);_p.y=clamp(_p.y+_p.vy*_dt,157,468);
    if(_ax!=0)_p.facing=sign(_ax);if(_ax!=0 || _ay!=0)_p.facingY=sign(_ay);
}
function rh_campaign_prompt(_s,_labels) {
    var _objects=[{x:240,y:220},{x:470,y:350},{x:730,y:220},{x:860,y:450}];_s.prompt=undefined;
    for(var _i=0;_i<4;++_i)if(rh_near(_s,_objects[_i].x,_objects[_i].y,68)){_s.prompt={key:"E",label:_labels[_i],x:_objects[_i].x,y:_objects[_i].y-70};break;}
}
function rh_campaign_use(_s) {
    var _c=_s.chapter,_r=_s.mission.resources;
    var _left=rh_near(_s,240,220,68),_middle=rh_near(_s,470,350,68),_right=rh_near(_s,730,220,68),_exit=rh_near(_s,860,450,68);
    switch(_s.phase) {
        case "circuit":
            if(_left || _middle){if(_left)_c.reading=true;else _c.inspection=true;rh_story(_s,"circuit:clue","Jack / Engineer",_left?"The sunlight is steady, but inverter output keeps cutting out.":"The fitted inverter has a fault light. The spare passes its self-check.");}
            else if(_right){
                if(!_c.reading || !_c.inspection)rh_message(_s,"Two clues first. Check the monitor and work bench.");
                else if(!rh_narrative_resolved(_s,"circuit-evidence"))rh_narrative_offer(_s,"circuit-evidence");
                else if(!_c.sent)rh_story(_s,"circuit:plan","Jack / Engineer","The clues point to the inverter. Ask Earth to confirm?",[rh_choice("confirm","Send the evidence","A second opinion takes time.")]);
                else if(!_c.reply)rh_message(_s,"Earth is checking. The reserve keeps us safe.");
                else if(!_c.fixed)rh_story(_s,"circuit:plan","Earth / Mission Control","Confirmed. Jack will isolate the faulty inverter. Help finish the repair.",[rh_afford(_s,{spareParts:1,power:3})?rh_choice("replace","Fit the tested spare","The spare restores the full circuit."):rh_choice("bypass","Connect Jack's backup route","The backup gets us moving with less power.")]);
            }else if(_exit && _c.fixed)rh_campaign_enter(_s,"leak");break;
        case "garden":
            if(_left && !_c.planted){if(!rh_narrative_resolved(_s,"plant-comparison"))rh_narrative_offer(_s,"plant-comparison");else rh_garden_plant_story(_s);}
            else if(_middle && _c.planted && !_c.fed)rh_story(_s,"garden:meal","Emma / Commander","Everyone is here. Let us share dinner before the trip.",[rh_afford(_s,{food:10,water:2})?rh_choice("fresh","Serve the crew dinner","A fresh meal helps everyone feel ready."):(rh_afford(_s,{food:5})?rh_choice("packed","Serve the packed space meal","Everyone gets dinner."):rh_choice("share","Share the emergency food","Everyone eats together."))]);
            else if(_right && _c.planted && _c.fed && !_c.health)rh_station_begin(_s,"garden-health","signal",{variant:"health",title:"Link the crew sensor"});
            else if((_middle || _right) && !_c.health)rh_message(_s,_c.planted?"Share dinner with the crew first.":"Chloe needs help with the plants first.");
            else if(_exit && _c.planted && _c.fed && _c.health)rh_campaign_enter(_s,"comms");break;
        case "comms":
            if(_left || _middle){_c.camera=true;if(!_c.tuned)rh_station_begin(_s,"comms-align","relay",{title:"Our relay, up there"});else rh_message(_s,"The camera is lined up with our relay.");}
            else if(_right){if(!_c.tuned)rh_message(_s,"Find the clue, then aim at the relay.");else if(!_c.sent)rh_story(_s,"comms:send","Emma / Commander","Noah has the science notes. I have our crew update. We will send them together.",[rh_choice("crew","Send our crew report","Check Noah's archived solar clue before sending both reports.")]);else rh_message(_s,_c.reply?"Earth received both reports. Safe travels!":"The reply is crossing space. Explore while we wait.");}
            else if(_exit && _c.reply)rh_campaign_enter(_s,"explore");break;

    }
}
function rh_campaign_tick_model(_s,_dt,_input) {
    if(_s.paused || !is_undefined(_s.story) || !pocket_finite(_dt))return;
    if(_s.phase=="leak"){rh_leak_challenge_tick(_s,_dt,_input);return;}
    var _d=clamp(_dt,0,1/30);if(_d<=0)return;_s.time+=_d;_s.phaseTime+=_d;_s.messageTime=max(0,_s.messageTime-_d);
    var _c=_s.chapter,_r=_s.mission.resources;_s.discoveryTime=max(0,_s.discoveryTime-_d);
    if(_s.phase=="radiation"){
        rh_campaign_move(_s,_d,_input);if(_input.interact || (_c.allClearRead && rh_near(_s,880,470,42))){var _action=rh_radiation_interact(_c,_s.player);if(_action=="wrong-room")rh_stage_mistake(_s);}
        rh_radiation_update(_c,_d,_s.player,_input);
        var _keys=variable_struct_get_names(_c.flags);for(var _i=0;_i<array_length(_keys);++_i)rh_flag_set(_s,_keys[_i],variable_struct_get(_c.flags,_keys[_i]));
        _s.prompt=_c.prompt;_s.message=_c.message;_s.messageTime=_c.messageTime;_s.messagePriority=_c.messagePriority;
        if(_s.chapterCheckpoint!=_c.checkpoint){_s.chapterCheckpoint=_c.checkpoint;rh_save(_s,"radiation:"+_c.checkpoint);}
        if(_c.complete)rh_campaign_enter(_s,"ice");return;
    }
    if(_s.phase=="takeoff"){if(_s.phaseTime>=15){_s.phase="complete";_s.endingTime=0;rh_flag_set(_s,"returnedToEarth");rh_save(_s,"mission complete");}return;}
    if(_s.phase=="greenhouse") {
        if(_c.mode=="inspection") {
            var _cfg=_c.config,_dx=real(_input.right)-real(_input.left),_dy=real(_input.down)-real(_input.up),_len=max(1,sqrt(_dx*_dx+_dy*_dy));
            var _rate=_cfg.drone.idleDrainPerSecond+((_dx!=0 || _dy!=0)?_cfg.drone.movingDrainPerSecond:0),_elapsed=min(_d,_r.battery/_rate),_b=_cfg.world.bounds;
            _c.drone.x=clamp(_c.drone.x+_dx/_len*_cfg.drone.speed*_elapsed,_b.left,_b.right);_c.drone.y=clamp(_c.drone.y+_dy/_len*_cfg.drone.speed*_elapsed,_b.top,_b.bottom);_r.battery=max(0,_r.battery-_rate*_elapsed);
            if(_input.interact) {
                if(rh_native_count(_c.found)>0 && point_distance(_c.drone.x,_c.drone.y,_cfg.drone.start.x,_cfg.drone.start.y)<80)_c.mode="repair";
                else if(rh_pay(_s,_cfg.costs.scan))for(var _i=0;_i<array_length(_cfg.damage);++_i)if(!_c.found[_i] && point_distance(_c.drone.x,_c.drone.y,_cfg.damage[_i].x,_cfg.damage[_i].y)<=_cfg.drone.scanRadius){_c.found[_i]=true;rh_effect(_s,_cfg.effects.clueFound);}
                if(rh_native_count(_c.found)==array_length(_c.found))_c.mode="repair";
            }
            if(_r.battery<=0){_c.depleted=true;_c.mode="repair";}
            _s.prompt={key:"E",label:"Scan nearby",x:_c.drone.x*.82+70,y:_c.drone.y*.6+92};
        }
        if(_c.mode=="repair" || _c.mode=="result")rh_greenhouse_menu(_s);return;
    }
    if(_s.phase=="solar") {
        if(_c.mode=="active" || _c.mode=="returning") {
            if(_c.mode=="active" && _input.interact && rh_solar_board_open(_s))return;
            var _cfg=_c.config,_h=_cfg.grid.hatch,_reach=rh_flag(_s,"tetherDamaged")?_cfg.grid.damagedTetherTiles:_cfg.grid.tetherTiles;
            _c.suit=max(0,_c.suit-_cfg.suit.drainPerSecond*_d);_c.clock=min(_cfg.timing.moveSeconds,_c.clock+_d);
            var _low=max(_cfg.suit.lowOxygen,(abs(_c.x-_h.x)+abs(_c.y-_h.y))*_cfg.timing.moveSeconds*_cfg.suit.drainPerSecond+_cfg.suit.returnReserve);
            if(_c.suit<=_low){_c.mode="returning";_c.brushing=false;}
            var _dx=sign(real(_input.right)-real(_input.left)),_dy=_dx!=0?0:sign(real(_input.down)-real(_input.up));
            if(_dx!=0 || _dy!=0)_c.brushing=false;
            if(_c.mode=="returning"){_dx=sign(_h.x-_c.x);_dy=_dx!=0?0:sign(_h.y-_c.y);}
            if(_c.clock>=_cfg.timing.moveSeconds && (_dx!=0 || _dy!=0)) {
                _c.clock=0;var _nx=_c.x+_dx,_ny=_c.y+_dy;
                if(_nx>=0 && _nx<_cfg.grid.columns && _ny>=0 && _ny<_cfg.grid.rows && abs(_nx-_h.x)+abs(_ny-_h.y)<=_reach){_c.x=_nx;_c.y=_ny;if(_nx!=_h.x || _ny!=_h.y)_c.leftHatch=true;if(_c.mode=="active"){var _entered=rh_solar_tile(_c);if(_entered>=0)_c.tiles[_entered].progress=1;}}
            }
            var _tile=rh_solar_tile(_c);
            if(_c.suit<=0)rh_solar_finish(_s,true);
            else if((_c.leftHatch || _c.mode=="returning") && _c.x==_h.x && _c.y==_h.y)rh_solar_finish(_s);
            _s.prompt={key:"E",label:_c.mode=="returning"?"Returning safely":(rh_solar_connector_index(_c)>=0?"Reconnect isolated plug":"Move to clear dust"),x:143+_c.x*102,y:121+_c.y*69};
        }
        if(_c.mode=="investigate" || _c.mode=="result")rh_solar_menu(_s);return;
    }
    if(_s.phase=="explore" || _s.phase=="return") {
        var _exploring=_s.phase=="explore";
        if((_exploring && _c.phase!="surveying") || (!_exploring && _c.phase=="preflight"))rh_campaign_move(_s,_d,_input);
        if((_input.interact && !(_exploring && _c.phase=="surveying")) || (_exploring && _c.phase=="report" && rh_near(_s,850,450,42))) {
            if(!_exploring && _c.phase=="preflight" && (rh_near(_s,185,185,60) || rh_near(_s,720,185,60)) && rh_narrative_offer(_s,"return-plan"))return;
            if(_exploring && _c.phase=="sampling" && !is_struct(_c.process) && rh_near(_s,730,365,65)){rh_station_begin(_s,"explore-seal","seal",{title:"Keep Earth out of our sample"});return;}
            if(!_exploring && _c.phase=="preflight" && !is_struct(_c.process) && (!variable_struct_exists(_c,"harnessChecked") || !_c.harnessChecked) && rh_near(_s,720,185,65)){rh_station_begin(_s,"return-harness","filter",{variant:"harness",title:"Every seat. Everyone home."});return;}
            var _action={action:""};
            if(_exploring && _c.phase=="planning" && !is_struct(_c.process)){
                var _nearest=explore__nearest(_c,_s.player);
                if(_nearest=="shortRoute" || _nearest=="longRoute"){rh_survey_begin(_c,_nearest=="shortRoute"?"short":"long");_action.action=_nearest;}
                else _action=explore_interact(_c,_s.player);
            }else _action=_exploring?explore_interact(_c,_s.player):return_interact(_c,_s.player);
            if(_action.action=="facts")rh_story(_s,"expedition:facts","NASA discovery",_exploring?_c.config.science.paragraphs[0]:_c.config.facts[0].text);
        }
        if(!is_undefined(_s.story))return;
        if(_exploring){if(_c.phase=="surveying")rh_survey_update(_c,_d,_input,_s.player);else explore_update(_c,_d,_input,_s.player);}else {
            if(_c.phase=="cruise" && (pocket_flag(_input,"interact") || pocket_flag(_input,"skip") || (variable_struct_exists(_input,"pointer") && pocket_flag(_input.pointer,"pressed"))))_c.journeyProgress=1;
            return_update(_c,_d,_input,_s.player);
        }
        _s.mission.resources=_c.resources;_s.mission.flags=_c.flags;
        _s.prompt=is_struct(_c.prompt)?{key:"E",label:_c.prompt.label,x:_c.prompt.x,y:_c.prompt.y-68}:undefined;
        if(_exploring && is_struct(_s.prompt)) {
            if(_s.prompt.x==280)_s.prompt.label="Start short survey";
            if(_s.prompt.x==700)_s.prompt.label="Start long survey";
        }
        _s.message=_c.message;_s.messageTime=_c.messageTime;
        if(_s.chapterCheckpoint!=_c.checkpoint){_s.chapterCheckpoint=_c.checkpoint;rh_save(_s,_c.checkpoint);}
        if(_c.complete) {
            if(_exploring){rh_flag_set(_s,"contaminationCleared",_c.flags.contaminationCleaned);rh_campaign_enter(_s,"return");}
            else {rh_record_stage(_s,"return");rh_science_earn(_s,"return");rh_home_enter(_s);}
        }
        return;
    }
    if(!(_s.phase=="ice" && _c.drillOpen))rh_campaign_move(_s,_d,_input);
    if(_s.phase=="ice") {
        if(_c.drillOpen) {
            _c.driller.power=_c.resources.power;pocket_update(_c.driller,_d,_input);_c.resources.power=_c.driller.power;
            _s.prompt=undefined;_s.messageTime=0;
            if(_c.driller.exitRequested){
                var _fresh=max(0,_c.driller.collected-_c.drillCredited),_bank=min(12-_c.resources.ice,_fresh);
                _c.resources.ice+=_bank;_c.drillCredited+=_bank;_c.drillOpen=false;
                if(_c.resources.ice>=1)_c.milestones.drilled=true;
                _c.message="Ice banked. Melt and filter it, then protect drinking water.";_c.messageTime=7;
            }
        }else {
            if(_input.interact || (_c.ready && rh_near(_s,860,450,42))){
                if(rh_near(_s,240,220,64)){
                    _c.activeTask="";_c.drillOpen=true;_c.driller.exitRequested=false;_c.driller.accepted=false;
                    _c.driller.power=_c.resources.power;_c.driller.interactionHeld=true;
                }else ice_interact(_c,_s.player);
            }
            if(!_c.drillOpen)ice_update(_c,_d,{},_s.player);
            _s.prompt=(!_c.drillOpen && _c.prompt.visible)?_c.prompt:undefined;_s.message=_c.message;_s.messageTime=_c.messageTime;
        }
        _r.power=clamp(_r.power+_c.resources.power-_c.lastPower,0,100);_c.lastPower=_c.resources.power;
        if(_c.complete){rh_flag_set(_s,"shipSupplied");rh_flag_set(_s,"crewWaterReserved");rh_flag_set(_s,"shipOxygenReady");_r.water=clamp(_r.water+_c.resources.water,0,100);rh_campaign_enter(_s,"garden");}return;
    }
    if(_s.phase=="circuit" && _c.sent && !_c.reply){_c.wait+=_d;if(_c.wait>=_c.requiredWaitSeconds){_c.reply=true;rh_message(_s,"Earth reply received. Check the repair plan.");}}
    if(_s.phase=="comms" && _c.sent && !_c.reply){_c.wait+=_d;if(_c.wait>=_c.requiredWaitSeconds){_c.reply=true;rh_flag_set(_s,"reportReceived");rh_message(_s,"Earth received both reports. Safe travels!");}}
    if(_input.interact)rh_campaign_use(_s);
    if(!is_undefined(_s.story) || is_struct(_s.stationChallenge))return;
    if(rh_near(_s,860,450,42)){
        if(_s.phase=="circuit" && _c.fixed){rh_campaign_enter(_s,"leak");return;}
        if(_s.phase=="garden" && _c.planted && _c.fed && _c.health){rh_campaign_enter(_s,"comms");return;}
        if(_s.phase=="comms" && _c.reply){rh_campaign_enter(_s,"explore");return;}
    }
    switch(_s.phase){
        case "circuit":rh_campaign_prompt(_s,["Read power trace","Inspect inverter","Compare clues",_c.fixed?"Help the next room":"Restore the circuit"]);break;
        case "garden":rh_campaign_prompt(_s,["Help Chloe's plants","Share crew dinner","Check crew health","Send our report"]);break;
        case "comms":rh_campaign_prompt(_s,["Dish camera","Align relay",_c.sent?"Check reply":"Send report",_c.reply?"Explore before home":"Reply crossing space"]);break;
    }
}
function rh_campaign_retry(_s) {
    _s.story=undefined;_s.stationChallenge=undefined;
    if(array_contains(["greenhouse","solar"],_s.phase) || (_s.phase=="ice" && _s.chapter.drillOpen))rh_stage_start(_s,_s.phase,true);
    if(_s.phase=="ice"){
        if(_s.chapter.drillOpen)pocket_retry(_s.chapter.driller);
        else rh_message(_s,"Your map and banked ice stay safe. Reopen the drill for another plan.");
        return true;
    }
    if(_s.phase=="greenhouse"){rh_greenhouse_finish(_s);if(!rh_greenhouse_retry(_s))rh_greenhouse_menu(_s);return true;}
    if(_s.phase=="solar"){
        var _c=_s.chapter;_c.repair=undefined;
        if(_c.mode=="active" || _c.mode=="returning"){_c.mode="returning";_c.brushing=false;}
        else if(_c.mode=="result"){if(!rh_solar_begin(_s,true))rh_solar_menu(_s);}
        else rh_solar_menu(_s);return true;
    }
    return false;
}

function rh_donki_question(_s,_retry) {
    rh_story(_s,"comms:archive","Noah / Science crew",_retry?"X is above M. Compare letters before numbers. These are real archived 2024 solar records, not current Mars weather.":"Read the 2024 DONKI archive. X-class flares are stronger than M-class. Which record is strongest?",[
        rh_choice("M1.0","M1.0","9 May 2024"),rh_choice("M9.8","M9.8","8 May 2024"),
        rh_choice("X1.0","X1.0","8 May 2024"),rh_choice("X5.8","X5.8","11 May 2024")]);
}

// Shared actor/resources stay owned by the campaign; Stage5 owns its manual work.
function rh_leak_challenge_sync(_s) {
    var _l=_s.leak,_r=_s.mission.resources;
    _s.player.carrying=_l.patchCarried?"patch":"";
    if(_l.activeDiscovery!="" || _l.repairOpen || _l.task!="" || _l.setback){_s.player.vx=0;_s.player.vy=0;}
    _s.prompt=(_l.activeDiscovery!="" || _l.repairOpen || _l.task!="" || _l.setback)?undefined:_l.prompt;
    _s.message=_l.message;_s.messageTime=_l.messageTime;
    _r.oxygen=_l.oxygen;_r.water=_l.water;_r.battery=_l.battery;_s.air=_l.oxygen;_s.battery=_l.battery;
    for(var _i=0;_i<array_length(_l.discoveries);++_i)if(!array_contains(_s.mission.discoveries,_l.discoveries[_i]))array_push(_s.mission.discoveries,_l.discoveries[_i]);
    if(variable_struct_exists(_s.mission.stageStats,"leak"))variable_struct_get(_s.mission.stageStats,"leak").mistakes=max(variable_struct_get(_s.mission.stageStats,"leak").mistakes,_l.mistakes);
    if(!_l.setback && _l.checkpoint!=_s.leakCheckpoint){_s.leakCheckpoint=_l.checkpoint;rh_save(_s,"leak:"+_l.checkpoint);}
}
function rh_leak_challenge_tick(_s,_dt,_input) {
    var _l=_s.leak,_p=_s.player,_d=clamp(_dt,0,1/30);if(_d<=0)return;
    // Continue consumes its whole frame, including equipment and held-E input.
    if(_l.activeDiscovery!="") {
        if(pocket_flag(_input,"dismissDiscovery")){leak_demo_dismiss_discovery(_l);rh_leak_challenge_sync(_s);}
        return;
    }
    if(_l.setback){_p.vx=0;_p.vy=0;return;}
    if(_l.repairOpen || _l.task!=""){_p.vx=0;_p.vy=0;}else rh_campaign_move(_s,_d,_input);
    if(_l.repairOpen){if(variable_struct_exists(_input,"repair") && is_struct(_input.repair))leak_demo_repair(_l,_input.repair);}
    else if(_l.task!=""){if(variable_struct_exists(_input,"operate") && is_struct(_input.operate))leak_demo_operate(_l,_input.operate);}
    else if(_input.interact || (_l.allStable && rh_near(_s,860,450,42)))leak_demo_use(_l,_p);
    if(_l.activeDiscovery=="" && !_l.repairOpen && !_l.setback){
        _s.time+=_d;_s.phaseTime+=_d;
        leak_demo_update(_l,_d,{use:pocket_flag(_input,"held")},_p);
    }
    rh_leak_challenge_sync(_s);
    if(_l.phase=="complete"){rh_flag_set(_s,"habitatSafe");rh_campaign_enter(_s,"solar");}
}
