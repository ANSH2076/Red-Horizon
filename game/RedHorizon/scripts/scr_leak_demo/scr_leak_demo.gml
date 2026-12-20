// Isolated challenge: shared initial investigation/facts, manual station rules below.
function leak_demo_sites() {return [{x:120,y:265},{x:470,y:235},{x:730,y:210}];}
function leak_demo_state(_case=0) {
    var _s=stage5_state();
    _s.phase="investigate";_s.caseId=(is_real(_case)||is_int64(_case))&&!is_nan(_case)&&!is_infinity(_case)?floor(abs(_case)) mod 3:0;
    _s.introTime=0;_s.inspected=[false,false,false];_s.diagnosed=false;_s.repairOpen=false;
    _s.patchX=28;_s.patchY=-18;_s.patchAligned=false;_s.tabs=[false,false,false];
    _s.pressureVerified=false;_s.testRunning=false;_s.testProgress=0;_s.testStart=0;_s.pressureTrace=[];_s.pressureSuccessTime=0;
    _s.hissStrength=0;_s.crewMood="alert";_s.breakfastSaved=false;
    _s.activeDiscovery="";_s.discoveryQueue=[];_s.readDiscoveries=[];_s.audioSerial=0;_s.lastSound="";
    _s.task="";_s.waterConnected=false;_s.gasRoute=0;_s.cellClock=0;_s.cellNeedle=0;
    _s.sensorConnected=false;_s.heaterPower=0;_s.mistakes=0;_s.setback=false;_s.taskMessage="";
    _s.message="That's not the radio... find that leak!";_s.messageTime=5;
    return _s;
}
function leak_demo_near(_p) {
    if(!leak_demo_valid_player(_p))return -1;
    var _sites=leak_demo_sites(),_old=stage5_objects();
    var _all=[_sites[0],_sites[1],_sites[2],_old[0],_old[1],_old[3],_old[4],_old[5]];
    var _best=-1,_distance=59;
    for(var _i=0;_i<8;_i++) {
        var _d=point_distance(_p.x,_p.y,_all[_i].x,_all[_i].y);
        if(_d<=58&&_d<_distance){_distance=_d;_best=_i;}
    }
    return _best;
}
function leak_demo_valid_player(_p) {
    if(!is_struct(_p))return false;
    if(!variable_struct_exists(_p,"x")||!variable_struct_exists(_p,"y"))return false;
    if(!is_real(_p.x)||!is_real(_p.y))return false;
    return !is_nan(_p.x)&&!is_nan(_p.y)&&!is_infinity(_p.x)&&!is_infinity(_p.y);
}
function leak_demo_say(_s,_text){_s.message=_text;_s.messageTime=4;}
function leak_demo_cues(_s,_p) {
    if(!leak_demo_valid_player(_p)){_s.hissStrength=0;_s.prompt=undefined;return;}
    var _site=leak_demo_sites()[_s.caseId];
    _s.hissStrength=_s.leakSealed?0:max(0,1-point_distance(_p.x,_p.y,_site.x,_site.y)/420);
    var _i=leak_demo_near(_p);_s.prompt=undefined;
    if(_i<0||_s.phase=="complete")return;
    var _sites=leak_demo_sites(),_old=stage5_objects();
    var _all=[_sites[0],_sites[1],_sites[2],_old[0],_old[1],_old[3],_old[4],_old[5]];
    var _label="Inspect",_key="E";
    if(_i<3) {
        if(_i==_s.caseId&&_s.pressureVerified)return;
        _label=_i==_s.caseId&&_s.diagnosed?(!_s.leakSealed?(_s.patchCarried?"Fit patch":"Find seal kit"):
            (_s.pressureVerified?"Seal checked":(_s.testRunning?"Testing...":"Test seal"))):(_s.inspected[_i]?"Check again":"Inspect");
    }else switch(_i) {
        case 3:_label=_s.pressureRestored?"Air ready":(_s.pressureVerified?"Fill air":"Test seal first");break;
        case 4:_label=_s.patchCarried?"Kit packed":(_s.leakSealed?"Kit used":"Take seal kit");break;
        case 5:_label=_s.oxygenRestored&&_s.oxygen>=76?"Oxygen ready":"Operate OGA";break;
        case 6:_label=!_s.insulationFixed?"Secure MLI wrap":(_s.heatRestored&&_s.temperature>=72?"Warmth ready":"Operate heater");if(!_s.insulationFixed&&_s.pressureVerified)_key="HOLD E";break;
        case 7:_label=_s.allStable?"Crew safe!":"Check systems";break;
    }
    _s.prompt={key:_key,label:_label,x:_all[_i].x,y:_all[_i].y-58};
}
function leak_demo_use(_s,_p) {
    if(_s.activeDiscovery!=""||_s.paused||_s.phase=="complete"||_s.repairOpen||_s.task!=""||_s.setback)return false;
    var _i=leak_demo_near(_p);if(_i<0)return false;
    if(_i<3) {
        _s.inspected[_i]=true;
        if(_i!=_s.caseId){leak_demo_say(_s,_i==0?"No escaping air here. Keep listening.":"This panel holds pressure. Listen elsewhere.");leak_demo_cues(_s,_p);return true;}
        if(!_s.diagnosed){_s.diagnosed=true;_s.checkpoint="located";leak_demo_say(_s,"Found it! Bring the seal kit.");}
        else if(!_s.leakSealed){if(_s.patchCarried){_s.repairOpen=true;leak_demo_say(_s,"Center the patch. Secure every edge.");}else leak_demo_say(_s,"The Kapton + epoxy kit is waiting.");}
        else if(!_s.pressureVerified&&!_s.testRunning){_s.testRunning=true;_s.testProgress=0;_s.testStart=_s.pressure;_s.pressureTrace=[_s.pressure];leak_demo_say(_s,"Did it hold? Watch the pressure.");}
        else leak_demo_say(_s,_s.pressureVerified?"Pressure holds. Nice engineering!":"Checking the seal...");
        leak_demo_cues(_s,_p);return true;
    }
    if(_i==4){var _result=stage5_use(_s,_p);leak_demo_cues(_s,_p);return _result;}
    if(!_s.pressureVerified){leak_demo_say(_s,_s.leakSealed?"Test the seal before refilling.":"Find and seal the leak first.");leak_demo_cues(_s,_p);return true;}
    if(_i==5){
        if(!_s.pressureRestored)leak_demo_say(_s,"Fill cabin air first.");
        else if(_s.oxygenRestored&&_s.oxygen>=76)leak_demo_say(_s,"Oxygen ready. Your heater needs you.");
        else {_s.task="oxygen";_s.oxygenRestored=false;_s.taskMessage="Connect water. Route gases. Time each split.";}
        leak_demo_cues(_s,_p);return true;
    }
    if(_i==6){
        if(!_s.insulationFixed)leak_demo_say(_s,"Hold E. Secure the MLI wrap!");
        else if(_s.heatRestored&&_s.temperature>=72)leak_demo_say(_s,"Thermostat set. Warmth ready.");
        else {_s.task="heat";_s.heatRestored=false;_s.heaterPower=0;_s.taskMessage="Connect the sensor. Warm up. Lock green.";}
        leak_demo_cues(_s,_p);return true;
    }
    var _result=stage5_use(_s,_p);
    if(_s.phase=="complete") {_s.breakfastSaved=_s.water>=38;_s.crewMood="celebrate";leak_demo_say(_s,_s.breakfastSaved?"Crew safe. Breakfast water saved!":"Crew safe! Try saving breakfast water next.");}
    leak_demo_cues(_s,_p);return _result;
}

function leak_demo_repair(_s,_a) {
    if(_s.activeDiscovery!=""||_s.paused||!_s.repairOpen||_s.phase=="complete"||_s.setback)return false;
    if(variable_struct_exists(_a,"cancel")&&_a.cancel){_s.repairOpen=false;return false;}
    if(!_s.patchAligned) {
        if(variable_struct_exists(_a,"moveX"))_s.patchX=clamp(_s.patchX+_a.moveX,-90,90);
        if(variable_struct_exists(_a,"moveY"))_s.patchY=clamp(_s.patchY+_a.moveY,-65,65);
        if(variable_struct_exists(_a,"confirm")&&_a.confirm) {
            if(abs(_s.patchX)<=7&&abs(_s.patchY)<=7){_s.patchAligned=true;_s.patchX=0;_s.patchY=0;leak_demo_say(_s,"Good fit! Secure tabs 1, 2, 3.");}
            else leak_demo_say(_s,"Center the patch inside the outline.");
        }
    }else {
        if(variable_struct_exists(_a,"tab")&&_a.tab>=0&&_a.tab<3)_s.tabs[_a.tab]=true;
        if(variable_struct_exists(_a,"confirm")&&_a.confirm) {
            if(_s.tabs[0]&&_s.tabs[1]&&_s.tabs[2]){_s.leakSealed=true;_s.patchCarried=false;_s.repairOpen=false;_s.sealProgress=1.8;_s.checkpoint="sealed";_s.crewMood="hopeful";leak_demo_say(_s,"Quiet! Now test your seal.");}
            else leak_demo_say(_s,"One more edge needs securing.");
        }
    }
    return _s.leakSealed;
}
function leak_demo_setback(_s) {
    if(_s.phase=="complete")return false;
    if(((!_s.oxygenRestored||_s.oxygen<76)&&(_s.water<3||_s.battery<4))||((!_s.heatRestored||_s.temperature<72)&&_s.battery<1)) {
        _s.setback=true;_s.heaterPower=0;_s.mode="off";_s.taskMessage="Supplies low. R retries a safe checkpoint.";
    }
    return _s.setback;
}
function leak_demo_operate(_s,_a) {
    if(_s.activeDiscovery!=""||_s.paused||_s.phase=="complete"||_s.setback||_s.task=="")return false;
    if(leak_demo_setback(_s))return false;
    if(variable_struct_exists(_a,"cancel")&&_a.cancel){_s.task="";_s.heaterPower=0;return true;}
    if(_s.task=="oxygen") {
        if(variable_struct_exists(_a,"water")&&_a.water){_s.waterConnected=true;_s.taskMessage="Route O2 to cabin; H2 to recycle.";}
        if(variable_struct_exists(_a,"route")&&_a.route){_s.gasRoute=1-_s.gasRoute;_s.taskMessage=_s.gasRoute==1?"Paths set. Split while needle is green.":"Check labels. O2 belongs in cabin.";}
        if(variable_struct_exists(_a,"pulse")&&_a.pulse) {
            if(!_s.waterConnected){_s.taskMessage="Connect the water feed first.";return true;}
            if(_s.gasRoute!=1||_s.cellNeedle<0.3||_s.cellNeedle>0.7){_s.water=max(0,_s.water-1);_s.battery=max(0,_s.battery-2);_s.mistakes++;_s.taskMessage=_s.gasRoute!=1?"Gases crossed! Swap the splitter.":"Missed green. Wait, then split again.";}
            else {_s.water-=3;_s.battery-=4;_s.oxygen=min(100,_s.oxygen+12);leak_demo_sound(_s,"oxygen-batch");_s.taskMessage="Good split! Oxygen up. Plan the next batch.";}
            _s.cellClock=0;_s.cellNeedle=0;
            if(_s.oxygen>=80){_s.oxygenRestored=true;stage5_unlock(_s,"oxygen");_s.task="";leak_demo_say(_s,"Oxygen ready! Your careful splits did it.");if(!leak_demo_setback(_s)&&((_s.heatRestored&&_s.temperature>=72)||_s.battery>=12))_s.checkpoint="oxygen-ready";}
            else leak_demo_setback(_s);
        }
    }else if(_s.task=="heat") {
        if(variable_struct_exists(_a,"sensor")&&_a.sensor){_s.sensorConnected=true;_s.taskMessage="Sensor online. BOOST, then LOW near green.";}
        if(variable_struct_exists(_a,"power")&&_a.power&&_a.power>0&&!_s.sensorConnected)_s.taskMessage="Connect the temperature sensor first.";
        else if(variable_struct_exists(_a,"power")&&_a.power>=0&&_a.power<=2)_s.heaterPower=_a.power;
        if(variable_struct_exists(_a,"lock")&&_a.lock) {
            if(!_s.sensorConnected){_s.taskMessage="Connect the temperature sensor first.";return true;}
            if(_s.temperature>=72&&_s.temperature<=84){_s.temperature=80;_s.heaterPower=0;_s.heatRestored=true;leak_demo_sound(_s,"heat-ready");stage5_unlock(_s,"heat");_s.task="";leak_demo_say(_s,"Thermostat locked. Warmth ready!");if(!leak_demo_setback(_s)&&_s.oxygenRestored&&_s.oxygen>=80)_s.checkpoint="heat-ready";}
            else {_s.battery=max(0,_s.battery-1);_s.mistakes++;_s.taskMessage="Outside green. Adjust heat, then lock.";leak_demo_setback(_s);}
        }
    }
    return true;
}
function leak_demo_update(_s,_dt,_input,_p) {
    if(_s.activeDiscovery!=""||_s.paused||_s.phase=="complete"||is_nan(_dt)||is_infinity(_dt)||_dt<=0)return _s;
    if(_s.repairOpen){leak_demo_cues(_s,_p);return _s;}
    if(leak_demo_setback(_s)){leak_demo_cues(_s,_p);return _s;}
    var _d=min(_dt,0.05);_s.introTime+=_d;_s.pressureSuccessTime=max(0,_s.pressureSuccessTime-_d);_s.mode="off";
    var _safePlayer=leak_demo_valid_player(_p)?_p:{x:-10000,y:-10000};
    if(_s.task!="") {
        _s.time+=_d;_s.messageTime=max(0,_s.messageTime-_d);_s.discoveryTime=max(0,_s.discoveryTime-_d);
        if(_s.task=="oxygen") {_s.cellClock=(_s.cellClock+_d) mod 4;_s.cellNeedle=_s.cellClock<=2?_s.cellClock/2:(4-_s.cellClock)/2;}
        else if(_s.sensorConnected&&_s.heaterPower>0) {
            var _rate=_s.heaterPower==1?7:18,_cost=_s.heaterPower==1?0.9:2;
            _s.temperature+=_rate*_d;_s.battery=max(0,_s.battery-_cost*_d);
            if(_s.temperature>=92){_s.temperature=58;_s.heaterPower=0;_s.battery=max(0,_s.battery-3);_s.mistakes++;leak_demo_sound(_s,"heater-trip");_s.taskMessage="Too hot! Breaker tripped. Try LOW.";}
            leak_demo_setback(_s);
        }
    }else if(!_s.pressureVerified) {
        var _beforeBattery=_s.battery;stage5_update(_s,_d,{use:false},_safePlayer);_s.battery=_beforeBattery;
    }else {
        _s.time+=_d;_s.messageTime=max(0,_s.messageTime-_d);_s.discoveryTime=max(0,_s.discoveryTime-_d);
        _s.oxygen=max(18,_s.oxygen-0.05*_d);_s.temperature=max(10,_s.temperature-(_s.insulationFixed?0.06:0.14)*_d);
        if(!_s.insulationFixed) {
            _s.heaterProgress=_input.use&&point_distance(_safePlayer.x,_safePlayer.y,470,350)<=60?_s.heaterProgress+_d:0;
            if(_s.heaterProgress>=1.5){_s.insulationFixed=true;_s.heaterProgress=1.5;stage5_unlock(_s,"insulation");leak_demo_say(_s,"MLI wrap secured. Operate the heater!");}
        }
    }
    if(_s.testRunning) {
        if(abs(_s.pressure-_s.testStart)>0.2){_s.testRunning=false;_s.testProgress=0;leak_demo_say(_s,"Pressure changed. Check that seal again.");}
        else {_s.testProgress+=_d;if(array_length(_s.pressureTrace)<floor(_s.testProgress*2)+1)_s.pressureTrace[array_length(_s.pressureTrace)]=_s.pressure;if(_s.testProgress>=4){_s.testRunning=false;_s.pressureVerified=true;_s.pressureSuccessTime=2.4;_s.checkpoint="verified";stage5_unlock(_s,"seal");leak_demo_say(_s,"Seal verified! Nice engineering!");}}
    }
    _s.allStable=_s.pressureVerified&&_s.pressureRestored&&_s.leakSealed&&_s.oxygenRestored&&_s.heatRestored&&_s.pressure>=82&&_s.oxygen>=76&&_s.temperature>=72&&!_s.setback;
    _s.phase=!_s.diagnosed?"investigate":(!_s.leakSealed?"patch":(!_s.pressureVerified?"test":"restore"));
    _s.crewMood=_s.allStable?"happy":(_s.pressureVerified?"relieved":(_s.leakSealed?"hopeful":"alert"));
    leak_demo_cues(_s,_p);return _s;
}

// Queue contains all pending IDs including the active first item. Plain JSON-safe state.
function leak_demo_queue_discovery(_s,_id) {
    if(array_contains(_s.readDiscoveries,_id)||array_contains(_s.discoveryQueue,_id))return false;
    _s.discoveryQueue[array_length(_s.discoveryQueue)]=_id;
    if(_s.activeDiscovery=="")_s.activeDiscovery=_s.discoveryQueue[0];
    _s.discoveryTime=0;return true;
}
function leak_demo_dismiss_discovery(_s) {
    if(_s.activeDiscovery=="")return false;
    if(!array_contains(_s.readDiscoveries,_s.activeDiscovery))_s.readDiscoveries[array_length(_s.readDiscoveries)]=_s.activeDiscovery;
    if(array_length(_s.discoveryQueue)>0)array_delete(_s.discoveryQueue,0,1);
    _s.activeDiscovery=array_length(_s.discoveryQueue)>0?_s.discoveryQueue[0]:"";
    _s.discoveryTime=0;return true;
}
function leak_demo_sound(_s,_event){_s.audioSerial++;_s.lastSound=_event;}

// Call after Retry merges earned/read IDs from the checkpoint and current run.
function leak_demo_restore_reading(_s){
    _s.discoveryQueue=[];
    for(var _i=0;_i<array_length(_s.discoveries);_i++)if(!array_contains(_s.readDiscoveries,_s.discoveries[_i]))_s.discoveryQueue[array_length(_s.discoveryQueue)]=_s.discoveries[_i];
    _s.activeDiscovery=array_length(_s.discoveryQueue)>0?_s.discoveryQueue[0]:"";
}
