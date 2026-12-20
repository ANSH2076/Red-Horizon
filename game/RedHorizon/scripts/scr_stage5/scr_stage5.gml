// Resource values/rates are invented game status, not physical units.
function stage5_state() {
    return {phase:"leak",paused:false,time:0,pressure:58,oxygen:44,temperature:36,
        water:48,battery:64,leakSealed:false,patchCarried:false,sealProgress:0,
        pressureRestored:false,insulationFixed:false,heaterProgress:0,mode:"off",
        prompt:undefined,message:"Follow the hiss. Rescue your outpost!",messageTime:4,
        checkpoint:"arrival",allStable:false,oxygenRestored:false,heatRestored:false,
        discoveries:[],discoveryId:"",discoveryTime:0};
}
function stage5_discovery(_id) {
    static _eclss="https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/";
    static _thermal="https://science.nasa.gov/learn/basics-of-space-flight/chapter11-4/";
    switch(_id) {
        case "seal":return {title:"Leak detective!",fact:"A 2 mm hole leaked spacecraft air. Crew used Kapton tape temporarily, then epoxy sealant to stabilize pressure.",
            details:"NASA records this repair on Soyuz MS-09 in August 2018. Our kit combines those materials for a fictional hull repair. Tape is not a proven permanent repair for shattered glass. Real sealant curing is not our quick game timer.",
            sourceUrl:"https://www.nasa.gov/wp-content/uploads/2023/04/nasa-fy-2020-congressional-justification.pdf",recordId:"NASA FY2020 / LSO-9 / Soyuz MS-09, 2018-08-30",retrievedUtc:"2026-11-14",units:"historical diameter: mm; other information qualitative"};
        case "pressure":return {title:"Air is a team!",fact:"Cabin pressure and oxygen are different checks. NASA life-support systems manage both.",
            details:"Adding oxygen is not the same as fixing a leak or removing carbon dioxide. Our mixed-gas reserve is fictional equipment. The game keeps pressure and oxygen separate.",
            sourceUrl:_eclss,recordId:"NASA ECLSS / Overview",retrievedUtc:"2026-11-14",units:"not applicable: qualitative"};
        case "oxygen":return {title:"Water -> breath!",fact:"An Oxygen Generation Assembly uses electricity to split water into oxygen and hydrogen.",
            details:"The process is called electrolysis. Oxygen goes into cabin air; hydrogen is handled separately. Your game spends water and battery charge. Its rates are invented.",
            sourceUrl:_eclss,recordId:"NASA ECLSS / Oxygen Generation System",retrievedUtc:"2026-11-14",units:"not applicable: qualitative"};
        case "insulation":return {title:"Space blanket hero!",fact:"Multi-layer insulation, or MLI, helps spacecraft retain heat and reflect sunlight.",
            details:"NASA describes reflective spacecraft blankets, including those on Cassini. Your equipment wrap borrows that idea. It is a fictional repair, not a flight-qualified heater design.",
            sourceUrl:_thermal,recordId:"NASA Basics of Space Flight / Chapter 11 / MLI",retrievedUtc:"2026-11-14",units:"not applicable: qualitative"};
        case "heat":return {title:"Heat keeper!",fact:"Spacecraft use electric resistance heaters to keep equipment within its temperature limits.",
            details:"Insulation helps limit heat loss. Electric heaters add heat using power. NASA explains both. Your shared oxygen/heater circuit and status bars are simplified game rules.",
            sourceUrl:_thermal,recordId:"NASA Basics of Space Flight / Chapter 11 / electric heaters",retrievedUtc:"2026-11-14",units:"not applicable: qualitative"};
    }
    return undefined;
}
function stage5_unlock(_s,_id) {
    for(var _i=0;_i<array_length(_s.discoveries);_i++)if(_s.discoveries[_i]==_id)return;
    _s.discoveries[array_length(_s.discoveries)]=_id;_s.discoveryId=_id;_s.discoveryTime=9;
    if(variable_struct_exists(_s,"discoveryQueue"))leak_demo_queue_discovery(_s,_id);
}
function stage5_objects() {
    return [{x:240,y:200},{x:180,y:380},{x:730,y:180},
        {x:735,y:350},{x:470,y:350},{x:860,y:450}];
}
function stage5_near(_p) {
    var _objects=stage5_objects(),_near=-1,_distance=61;
    for(var _i=0;_i<6;_i++) {
        var _d=point_distance(_p.x,_p.y,_objects[_i].x,_objects[_i].y);
        if(_d<=60&&_d<_distance) {_distance=_d;_near=_i;}
    }
    return _near;
}
function stage5_say(_s,_text) {_s.message=_text;_s.messageTime=3;}
function stage5_prompt(_s,_p) {
    var _i=stage5_near(_p);_s.prompt=undefined;
    if(_i<0||_s.phase=="complete") return;
    var _labels=[_s.pressureRestored?"Air ready":"Fill air",
        _s.patchCarried?"Kit packed":(_s.leakSealed?"Kit used":"Take seal kit"),
        _s.leakSealed?"Sealed":(_s.patchCarried?"Apply epoxy":"Find seal kit"),
        _s.mode=="oxygen"?"Stop OGA":"Start OGA",
        !_s.insulationFixed?"Secure MLI wrap":(_s.mode=="heat"?"Stop heater":"Warm up"),
        _s.allStable?"All set!":"Check systems"];
    var _o=stage5_objects()[_i];
    var _hold=(_i==2&&!_s.leakSealed&&_s.patchCarried)||(_i==4&&_s.leakSealed&&!_s.insulationFixed);
    _s.prompt={key:_hold?"HOLD E":"E",label:_labels[_i],x:_o.x,y:_o.y-58};
}
function stage5_use(_s,_p) {
    if(_s.paused||_s.phase=="complete") return false;
    var _i=stage5_near(_p);if(_i<0)return false;
    switch(_i) {
        case 0:
            if(!_s.leakSealed) stage5_say(_s,"Seal the leak first.");
            else if(!_s.pressureRestored) {
                _s.pressure=92;_s.oxygen=max(_s.oxygen,48);_s.pressureRestored=true;
                _s.checkpoint="air-ready";stage5_say(_s,"Air reserve online. Oxygen mission next!");stage5_unlock(_s,"pressure");
            }else stage5_say(_s,"Reserve connected. Pressure holds.");
            break;
        case 1:
            if(!_s.leakSealed&&!_s.patchCarried) {_s.patchCarried=true;stage5_say(_s,"Kapton tape + epoxy. Seal team, go!");} break;
        case 2: stage5_say(_s,_s.leakSealed?"Hiss stopped. Nice save!":(_s.patchCarried?"Hold E. Tape, then epoxy!":"Grab the Kapton + epoxy kit."));break;
        case 3:
            if(!_s.leakSealed)stage5_say(_s,"Seal the leak first.");
            else if(!_s.pressureRestored)stage5_say(_s,"Fill cabin air first.");
            else if(_s.mode=="oxygen")_s.mode="off";
            else if(_s.water<1)stage5_say(_s,"Water empty. R retries safely.");
            else if(_s.battery<2)stage5_say(_s,"Switch off. Let the battery recharge.");
            else {_s.mode="oxygen";stage5_say(_s,"OGA online! Water + power become oxygen.");}break;
        case 4:
            if(!_s.leakSealed)stage5_say(_s,"Seal the leak first.");
            else if(!_s.insulationFixed)stage5_say(_s,"Hold E. Secure the MLI wrap!");
            else if(_s.mode=="heat")_s.mode="off";
            else if(_s.battery<2)stage5_say(_s,"Switch off. Let the battery recharge.");
            else {_s.mode="heat";stage5_say(_s,"Heat on! Oxygen generator takes a break.");}break;
        case 5:
            if(_s.allStable) {_s.phase="complete";_s.mode="off";stage5_say(_s,"A little breathing room.");}
            else stage5_say(_s,!_s.leakSealed?"Seal, then restore the systems.":(!_s.pressureRestored?"The air reserve is waiting.":(_s.oxygen<76?"A little more oxygen.":"A little more warmth.")));
            break;
    }
    stage5_prompt(_s,_p);return true;
}
function stage5_update(_s,_dt,_input,_p) {
    if(_s.paused||_s.phase=="complete"||is_nan(_dt)||is_infinity(_dt)||_dt<=0)return _s;
    var _d=min(_dt,0.05),_i=stage5_near(_p);_s.time+=_d;_s.messageTime=max(0,_s.messageTime-_d);_s.discoveryTime=max(0,_s.discoveryTime-_d);
    if(!_s.leakSealed) {
        _s.pressure=max(12,_s.pressure-0.60*_d);_s.oxygen=max(18,_s.oxygen-0.35*_d);_s.temperature=max(10,_s.temperature-0.40*_d);
        _s.sealProgress=_input.use&&_i==2&&_s.patchCarried?_s.sealProgress+_d:0;
        if(_s.sealProgress>=1.8) {_s.leakSealed=true;_s.patchCarried=false;_s.sealProgress=1.8;_s.checkpoint="sealed";stage5_say(_s,"Hiss stopped! Refill the cabin air.");stage5_unlock(_s,"seal");}
    }else {
        _s.oxygen=max(18,_s.oxygen-0.05*_d);_s.temperature=max(10,_s.temperature-(_s.insulationFixed?0.06:0.14)*_d);
        if(!_s.insulationFixed) {
            _s.heaterProgress=_input.use&&_i==4?_s.heaterProgress+_d:0;
            if(_s.heaterProgress>=1.5) {_s.insulationFixed=true;_s.heaterProgress=1.5;stage5_say(_s,"MLI wrap secured. Wake the heater!");stage5_unlock(_s,"insulation");}
        }
    }
    if(_s.mode=="oxygen") {
        if(!_s.leakSealed||!_s.pressureRestored||_s.water<1.1*_d||_s.battery<0.8*_d) {_s.mode="off";stage5_say(_s,_s.water<1?"Water empty. R retries safely.":"Power low. Standby recharges.");}
        else {
            _s.oxygen=min(100,_s.oxygen+3.8*_d);_s.water=max(0,_s.water-1.1*_d);_s.battery=max(0,_s.battery-0.8*_d);
            if(_s.oxygen>=90) {_s.mode="off";_s.oxygenRestored=true;_s.checkpoint="oxygen-ready";stage5_say(_s,"Breath boost complete! Power the heater next.");stage5_unlock(_s,"oxygen");}
        }
    }else if(_s.mode=="heat") {
        if(!_s.insulationFixed||_s.battery<_d) {_s.mode="off";stage5_say(_s,"Power low. Standby recharges.");}
        else {
            _s.temperature=min(100,_s.temperature+4*_d);_s.battery=max(0,_s.battery-_d);
            if(_s.temperature>=86) {
                _s.mode="off";_s.heatRestored=true;
                if(_s.pressureRestored&&_s.pressure>=82&&_s.oxygen>=82)_s.checkpoint="heat-ready";
                stage5_say(_s,"Warm again! Your crew is waiting.");stage5_unlock(_s,"heat");
            }
        }
    }else _s.battery=min(100,_s.battery+0.5*_d);
    if(_s.leakSealed&&_s.pressureRestored&&_s.oxygen>=76)stage5_unlock(_s,"oxygen");
    if(_s.leakSealed&&_s.insulationFixed&&_s.temperature>=72)stage5_unlock(_s,"heat");
    _s.allStable=_s.leakSealed&&_s.pressureRestored&&_s.pressure>=82&&_s.oxygen>=76&&_s.temperature>=72&&_s.insulationFixed;
    _s.phase=!_s.leakSealed?"leak":(!_s.pressureRestored||_s.oxygen<76?"air":"heat");
    stage5_prompt(_s,_p);return _s;
}
