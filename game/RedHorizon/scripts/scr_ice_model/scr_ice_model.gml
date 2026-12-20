/// Standalone GML counterpart. All units/rates are fictional game balance.
/// No instance, room, input-device or drawing access. Import into one GML Code script.
/// Native empty task is ""; hidden prompt is {visible:false,...}, both JSON-safe.
function ice_objects() {
    return {drill:{x:240,y:220}, purifier:{x:480,y:330}, oxygen:{x:730,y:220},
        reserve:{x:240,y:400}, exit:{x:860,y:450}};
}
function ice_clean(_n) { return max(0,_n); }
function ice_import(_r,_key,_max,_fallback) {
    if (!is_struct(_r) || !variable_struct_exists(_r,_key)) return _fallback;
    var _n = variable_struct_get(_r,_key);
    return (is_real(_n) && !is_nan(_n) && !is_infinity(_n)) ? clamp(_n,0,_max) : _fallback;
}
function ice_create(_resources=undefined) {
    return {phase:"ice", paused:false, time:0,
        resources:{power:ice_import(_resources,"power",32,32), ice:ice_import(_resources,"ice",12,0),
            water:ice_import(_resources,"water",12,0), oxygen:ice_import(_resources,"oxygen",12,0)},
        crewReserve:0, activeTask:"", progress:0, interactionHeld:false,
        milestones:{drilled:false,purified:false}, ready:false, complete:false, checkpoint:"arrival",
        prompt:{visible:false,key:"E",label:"",x:0,y:0}, target:"drill", objective:"Find water beneath the red soil.",
        message:"Crew: We need water to drink and oxygen to breathe.", messageTime:6};
}
function ice_nearest(_player) {
    if (!is_struct(_player)) return "";
    if (!variable_struct_exists(_player,"x") || !variable_struct_exists(_player,"y")) return "";
    if (!is_real(_player.x) || !is_real(_player.y) || is_nan(_player.x) || is_nan(_player.y)
        || is_infinity(_player.x) || is_infinity(_player.y)) return "";
    var _objects = ice_objects(), _ids = ["drill","purifier","oxygen","reserve","exit"];
    var _found = "", _distance = 64;
    for (var _i=0; _i<array_length(_ids); _i++) {
        var _o = variable_struct_get(_objects,_ids[_i]);
        var _d = point_distance(_player.x,_player.y,_o.x,_o.y);
        if (_d <= _distance) { _found=_ids[_i]; _distance=_d; }
    }
    return _found;
}
function ice_available(_s,_task) {
    var _r = _s.resources;
    switch (_task) {
        case "drill": return min(_r.power,12-_r.ice);
        case "purifier": return min(_r.power,_r.ice,12-_r.water);
        case "oxygen": return min(_r.power/2,_r.water,(8-_r.oxygen)/2);
        case "solar": return (32-_r.power)/4;
    }
    return 0;
}
function ice_say(_s,_message) { _s.message=_message; _s.messageTime=5; }
function ice_blocked(_s,_task) {
    var _r = _s.resources;
    if (_task == "solar") return "Battery full. Choose a machine.";
    if (_task == "oxygen" && _r.oxygen >= 8-0.00000001) return "Oxygen ready. Keep the rest of our water.";
    if (_task == "drill" && _r.ice >= 12-0.00000001) return "Ice bin full. Melt and filter it next.";
    if (_task == "purifier" && _r.water >= 12-0.00000001) return "Water tank full. Store drinking water or make oxygen.";
    if (_r.power <= 0.00000001) return "Power empty. E at the crew water stand unfolds backup solar.";
    if (_task == "purifier" && _r.ice <= 0.00000001) return "Drill some ice first.";
    if (_task == "oxygen" && _r.water <= 0.00000001) return "No spare water. Drill, melt and filter more.";
    return "Choose the next machine.";
}
function ice_refresh(_s,_player) {
    var _r = _s.resources, _eps = 0.00000001;
    _s.ready = _s.crewReserve >= 3-_eps && _r.oxygen >= 8-_eps;
    if (_s.ready) { _s.checkpoint=_s.complete?"complete":"ready"; _s.target="exit"; _s.objective="Water saved. Oxygen ready. Meet the crew."; }
    else if (_r.power<=_eps) { _s.target="reserve"; _s.objective="Unfold backup solar at the crew water stand."; }
    else if (_s.crewReserve<3-_eps && _r.water>_eps) { _s.target="reserve"; _s.objective="Set drinking water aside for the crew."; }
    else if (_r.oxygen<8-_eps && _r.water>_eps) { _s.target="oxygen"; _s.objective="Use spare water and power to make oxygen."; }
    else if (_r.ice>_eps) { _s.target="purifier"; _s.objective="Melt and filter the ice into clean water."; }
    else { _s.target="drill"; _s.objective="Drill ice. Water is shared by crew and oxygen."; }
    if (!_s.ready && !_s.complete) {
        if (_s.crewReserve>=3-_eps) _s.checkpoint="crew-water";
        else if (_s.milestones.purified) _s.checkpoint="clean-water";
        else if (_s.milestones.drilled) _s.checkpoint="ice-found";
        else _s.checkpoint="arrival";
    }
    _s.prompt={visible:false,key:"E",label:"",x:0,y:0};
    var _id=ice_nearest(_player);
    if (_id=="" || _s.complete) return;
    var _label="";
    switch (_id) {
        case "drill": _label="Start drill"; break;
        case "purifier": _label="Melt + filter"; break;
        case "oxygen": _label=_r.oxygen>=8-_eps?"Oxygen ready":"Make oxygen"; break;
        case "reserve":
            if (_s.crewReserve<3-_eps && _r.water>_eps) _label="Save drinking water";
            else if (_s.activeTask=="solar") _label="Stop solar";
            else if (_r.power<32-_eps) _label="Unfold solar";
            else _label="Crew water stand";
            break;
        case "exit": _label=_s.ready?"Meet the crew":"Check supplies"; break;
    }
    if (_s.activeTask==_id) _label="Stop "+_id;
    var _o=variable_struct_get(ice_objects(),_id);
    _s.prompt={visible:true,key:"E",label:_label,x:_o.x,y:_o.y-68};
}
function ice_interact(_s,_player) {
    if (_s.paused || _s.complete) return {handled:false,action:""};
    var _id=ice_nearest(_player), _eps=0.00000001;
    if (_id=="") return {handled:false,action:""};
    var _action="hint";
    if (_id=="exit") {
        ice_refresh(_s,_player);
        if (_s.ready) {
            _s.complete=true; _s.phase="complete"; _s.activeTask=""; _s.progress=0;
            _s.checkpoint="complete"; _action="complete";
            ice_say(_s,"Crew: You saved water for us and made air. Come on in.");
        } else ice_say(_s,_s.crewReserve<3-_eps?"Save 3 water for drinking at the crew water stand.":"Make 8 oxygen, then meet us here.");
    } else if (_id=="reserve" && _s.crewReserve<3-_eps && _s.resources.water>_eps) {
        var _amount=min(3-_s.crewReserve,_s.resources.water);
        _s.resources.water=ice_clean(_s.resources.water-_amount); _s.crewReserve=ice_clean(_s.crewReserve+_amount);
        _action="water-reserved";
        ice_say(_s,_s.crewReserve>=3-_eps?"Crew: Drinking water is safe. The oxygen machine cannot use it.":"Crew: A start. We still need more drinking water.");
    } else {
        var _task=_id=="reserve"?"solar":_id;
        if (_s.activeTask==_task) { _s.activeTask=""; _s.progress=0; _action="task-off"; ice_say(_s,"Stopped. Supplies stay safe."); }
        else if (ice_available(_s,_task)<=_eps) ice_say(_s,ice_blocked(_s,_task));
        else {
            _s.activeTask=_task; _s.progress=0; _action=_task+"-on";
            switch (_task) {
                case "drill": ice_say(_s,"Drill running. Ice costs power."); break;
                case "purifier": ice_say(_s,"Melting and filtering. Clean water costs ice and power."); break;
                case "oxygen": ice_say(_s,"Water + power become oxygen. Save drinking water too."); break;
                case "solar": ice_say(_s,"Backup solar open. Power is returning. No rush."); break;
            }
        }
    }
    ice_refresh(_s,_player);
    return {handled:true,action:_action};
}
function ice_update(_s,_dt,_input={},_player=undefined) {
    if (_s.paused || _s.complete || !is_real(_dt) || is_nan(_dt) || is_infinity(_dt) || _dt<=0) return _s;
    _dt=min(_dt,0.25); _s.time=ice_clean(_s.time+_dt); _s.messageTime=ice_clean(_s.messageTime-_dt);
    var _pressed=variable_struct_exists(_input,"interact") && _input.interact;
    if (_pressed && !_s.interactionHeld) ice_interact(_s,_player);
    _s.interactionHeld=_pressed;
    var _task=_s.activeTask;
    if (_task!="") {
        var _elapsed=max(0,min(_dt,ice_available(_s,_task))), _r=_s.resources;
        switch (_task) {
            case "drill":
                _r.power=ice_clean(_r.power-_elapsed); _r.ice=ice_clean(_r.ice+_elapsed);
                _s.milestones.drilled=_s.milestones.drilled || _r.ice>=1; break;
            case "purifier":
                _r.power=ice_clean(_r.power-_elapsed); _r.ice=ice_clean(_r.ice-_elapsed); _r.water=ice_clean(_r.water+_elapsed);
                _s.milestones.purified=_s.milestones.purified || _r.water>=1; break;
            case "oxygen":
                _r.power=ice_clean(_r.power-2*_elapsed); _r.water=ice_clean(_r.water-_elapsed); _r.oxygen=ice_clean(_r.oxygen+2*_elapsed); break;
            case "solar": _r.power=ice_clean(_r.power+4*_elapsed); break;
        }
        _s.progress=ice_clean((_s.progress+_elapsed) mod 1);
        if (ice_available(_s,_task)<=0.00000001) { _s.activeTask=""; _s.progress=0; ice_say(_s,ice_blocked(_s,_task)); }
    }
    ice_refresh(_s,_player);
    return _s;
}
