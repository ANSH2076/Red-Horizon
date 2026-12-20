/// Standalone pocket drilling model for GameMaker LTS 2026 GML Code.
/// Inputs: pocket_create({seed:7,power:32}), pocket_interact(state,{x,y}),
/// pocket_update(state,seconds,{left,right,up,down,interact,pointer:{x,y,pressed}}), pocket_retry(state).
/// Outputs: JSON-safe mutable state and {handled,action} interaction result.
/// Empty node/bore/parent is -1; empty rock id is "". One scan per attempt is free; retry restores their allowance.
/// Pockets, credits and rates are invented game balance, not measured Mars ice.
/// Import as a separate script. No room, drawing, keyboard or DOM dependencies.
function pocket_finite(_v) { return is_real(_v) && !is_nan(_v) && !is_infinity(_v); }
function pocket_clean(_v) { return max(0,_v); }
function pocket_flag(_s,_key) { return is_struct(_s) && variable_struct_exists(_s,_key) && variable_struct_get(_s,_key); }
function pocket_bounds() { return {left:40,right:920,top:180,bottom:474,surfaceY:166}; }
function pocket_ui() {
    return {rig:{x:40,y:96,w:104,h:34,label:"BASE"},scan:{x:156,y:96,w:104,h:34,label:"SCAN 3 FREE"},
        pipe:{x:272,y:96,w:104,h:34,label:"PIPE"},retry:{x:652,y:96,w:118,h:34,label:"R RETRY"},
        leave:{x:792,y:96,w:128,h:34,label:"E LEAVE"}};
}
function pocket_create(_options={}) {
    var _seed=7,_power=32;
    if (variable_struct_exists(_options,"seed") && pocket_finite(_options.seed)) _seed=int64(_options.seed) & $ffffffff;
    if (variable_struct_exists(_options,"power") && pocket_finite(_options.power)) _power=clamp(_options.power,0,32);
    var _rng=_seed,_pockets=[],_rocks=[];
    var _layout=[["shallow-west",160,245,32,23,1.6],["shallow-mid",390,266,38,25,2.4],
        ["shallow-east",685,235,34,23,1.4],["deep-west",260,412,51,29,4],
        ["deep-mid",535,416,52,29,4.5],["deep-east",820,402,43,28,3.2],
        ["west-rock",310,326,60,32,0],["mid-rock",650,334,52,33,0],["east-rock",795,280,29,22,0]];
    for (var _i=0;_i<array_length(_layout);_i++) {
        var _row=_layout[_i];
        _rng=(_rng*1664525+1013904223) mod 4294967296;
        var _x=_row[1]+floor((_rng/4294967296-.5)*20+.5);
        _rng=(_rng*1664525+1013904223) mod 4294967296;
        var _y=_row[2]+floor((_rng/4294967296-.5)*20+.5);
        if (_i<6) array_push(_pockets,{id:_row[0],x:_x,y:_y,rx:_row[3],ry:_row[4],capacity:_row[5],remaining:_row[5],known:false,connected:false});
        else array_push(_rocks,{id:_row[0],x:_x,y:_y,rx:_row[3],ry:_row[4],known:false});
    }
    return {seed:_seed,attempt:1,budget:200,status:"survey",collected:0,goal:7,power:_power,tool:"pipe",scansRemaining:1,
        cursor:{x:480,y:260},selectedNode:0,nodes:[{id:0,x:480,y:166,rig:true,drilled:true,parent:-1}],pipes:[],pockets:_pockets,rocks:_rocks,scans:[],notes:[],activeBore:-1,
        message:"Base ready. Use one free scan, then extend pipes below the surface.",exitRequested:false,accepted:false,
        paused:false,time:0,interactionHeld:false,pointerHeld:false,lastPointer:{valid:false,x:0,y:0}};
}
function pocket_contact(_a,_b,_e) {
    var _dx=(_b.x-_a.x)/_e.rx,_dy=(_b.y-_a.y)/_e.ry,_x=(_a.x-_e.x)/_e.rx,_y=(_a.y-_e.y)/_e.ry;
    var _c=_x*_x+_y*_y-1;if (_c<=0) return 0;
    var _aa=_dx*_dx+_dy*_dy;if (_aa<0.0000001) return -1;
    var _bb=2*(_x*_dx+_y*_dy),_d=_bb*_bb-4*_aa*_c;if (_d<0) return -1;
    var _t=(-_bb-sqrt(_d))/(2*_aa);return _t>=0 && _t<=1 ? _t : -1;
}
function pocket_reveal(_s,_x,_y,_radius,_kind) {
    var _count=array_length(_s.notes),_add=_kind=="scan" || _count==0;
    if (!_add) {var _last=_s.notes[_count-1];_add=_last.kind!=_kind || point_distance(_last.x,_last.y,_x,_y)>12;}
    if (_add) array_push(_s.notes,{x:_x,y:_y,radius:_radius,kind:_kind});
    for (var _group=0;_group<2;_group++) {
        var _items=_group==0?_s.pockets:_s.rocks;
        for (var _i=0;_i<array_length(_items);_i++) {
            var _e=_items[_i],_dx=max(0,abs(_e.x-_x)-_e.rx),_dy=max(0,abs(_e.y-_y)-_e.ry);
            if (sqrt(_dx*_dx+_dy*_dy)<=_radius) _e.known=true;
        }
    }
}
function pocket_refresh(_s) {
    if (_s.collected>=_s.goal-0.0000001) {_s.collected=_s.goal;_s.status="ready";_s.message="VICTORY! Sufficient water has been obtained. Press E to continue.";return;}
    if (_s.activeBore!=-1) {_s.status="drilling";return;}
    for (var _i=0;_i<array_length(_s.pockets);_i++) {
        var _p=_s.pockets[_i];if (_p.connected && _p.remaining>0.0000001 && _s.power>0.0000001) {_s.status="pumping";return;}
    }
    var _minimum=6.6;
    _s.status=_s.budget<_minimum-0.0000001?"exhausted":"survey";
    if (_s.status=="exhausted") _s.message="Planning credits used. Retry keeps your map and collected ice.";
    else if (_s.power<=0.0000001) _s.message="Battery empty. Leave and charge at crew water, then return.";
}
function pocket_retry(_s) {
    if (_s.paused || _s.collected>=_s.goal-0.0000001) return _s;
    _s.attempt++;_s.budget=200;_s.scansRemaining=1;
    _s.nodes=[{id:0,x:480,y:166,rig:true,drilled:true,parent:-1}];_s.pipes=[];_s.selectedNode=0;_s.activeBore=-1;
    for (var _i=0;_i<array_length(_s.pockets);_i++) _s.pockets[_i].connected=false;
    _s.tool="pipe";_s.exitRequested=false;_s.accepted=false;_s.interactionHeld=false;_s.pointerHeld=false;
    _s.message="Attempt "+string(_s.attempt)+". Your discoveries and collected ice are safe.";
    pocket_refresh(_s);return _s;
}
function pocket_hint(_s,_message) {_s.message=_message;return {handled:true,action:"hint"};}
function pocket_leave(_s) {_s.exitRequested=true;_s.accepted=_s.collected>=_s.goal-0.0000001;return {handled:true,action:_s.accepted?"accept":"leave"};}
function pocket_extend(_s,_target) {
    var _nearest=-1,_distance=18;
    for (var _i=0;_i<array_length(_s.nodes);_i++) {
        var _n=_s.nodes[_i],_d=point_distance(_n.x,_n.y,_target.x,_target.y);
        if (_n.drilled && _d<=_distance) {_nearest=_i;_distance=_d;}
    }
    if (_nearest!=-1) {_s.selectedNode=_s.nodes[_nearest].id;_s.message="Joint selected. Choose the next pipe endpoint.";return {handled:true,action:"node-selected"};}
    if (_target.y<180) return pocket_hint(_s,"Choose a point below the surface.");
    if (_s.activeBore!=-1) return pocket_hint(_s,"Let this pipe reach its joint first.");
    if (_s.selectedNode<0 || _s.selectedNode>=array_length(_s.nodes)) return pocket_hint(_s,"Select the base or a completed pipe joint.");
    var _from=_s.nodes[_s.selectedNode];if (!_from.drilled) return pocket_hint(_s,"Select a completed pipe joint.");
    var _length=point_distance(_from.x,_from.y,_target.x,_target.y);
    if (_length<16) return pocket_hint(_s,"Choose a point farther from the joint.");
    if (5+_length*.1>_s.budget+0.0000001) return pocket_hint(_s,"Choose a shorter pipe or retry for more planning credits.");
    var _fraction=1,_hit=-1;
    for (var _i=0;_i<array_length(_s.rocks);_i++) {
        var _t=pocket_contact(_from,_target,_s.rocks[_i]);if (_t!=-1 && _t<_fraction) {_fraction=_t;_hit=_i;}
    }
    _fraction=max(0,_fraction-(_hit!=-1?1/_length:0));
    var _x=_from.x+(_target.x-_from.x)*_fraction,_y=_from.y+(_target.y-_from.y)*_fraction;
    var _actual=point_distance(_from.x,_from.y,_x,_y);
    if (_actual<1) return pocket_hint(_s,"Stone is against this joint. Branch away from it.");
    var _to={id:array_length(_s.nodes),x:_x,y:_y,parent:_from.id,rig:false,drilled:false};
    var _pipe={id:array_length(_s.pipes),from:_from.id,to:_to.id,x1:_from.x,y1:_from.y,x2:_x,y2:_y,
        length:_actual,progress:0,blocked:_hit!=-1,rockId:(_hit!=-1?_s.rocks[_hit].id:"")};
    array_push(_s.nodes,_to);array_push(_s.pipes,_pipe);_s.budget=pocket_clean(_s.budget-(5+_actual*.1));_s.activeBore=_pipe.id;
    _s.message="Drill running. Completed pipes pump automatically.";pocket_refresh(_s);return {handled:true,action:"pipe-started"};
}
function pocket_interact(_s,_point) {
    if (_s.paused || _s.exitRequested || !is_struct(_point)) return {handled:false,action:""};
    if (!variable_struct_exists(_point,"x") || !variable_struct_exists(_point,"y")) return {handled:false,action:""};
    if (!pocket_finite(_point.x) || !pocket_finite(_point.y)) return {handled:false,action:""};
    var _x=_point.x,_y=_point.y,_ui=pocket_ui(),_ids=["rig","scan","pipe","retry","leave"];
    for (var _i=0;_i<array_length(_ids);_i++) {
        var _id=_ids[_i],_b=variable_struct_get(_ui,_id);
        if (_x>=_b.x && _x<=_b.x+_b.w && _y>=_b.y && _y<=_b.y+_b.h) {
            if (_id=="leave") return pocket_leave(_s);
            if (_id=="retry") {pocket_retry(_s);return {handled:true,action:"retry"};}
            if (_id=="rig") {
                _s.selectedNode=0;_s.tool="pipe";_s.message="Base selected. Choose the next pipe endpoint.";
                return {handled:true,action:"node-selected"};
            }
            _s.tool=_id;_s.message="Choose a joint, then its next pipe endpoint.";
            if (_id=="scan") _s.message="One free scan per attempt. Choose ground to scan. Notes survive retry.";
            return {handled:true,action:"tool-"+_id};
        }
    }
    if (_s.collected>=_s.goal-0.0000001) return pocket_leave(_s);
    if (_x<40 || _x>920 || _y<140 || _y>474) return {handled:false,action:""};
    if (_y<180) {
        if (point_distance(_x,_y,480,166)<=18) {
            _s.selectedNode=0;_s.tool="pipe";_s.message="Base selected. Choose the next pipe endpoint.";
            return {handled:true,action:"node-selected"};
        }
        return pocket_hint(_s,"The base stays in the center. Choose underground to build pipes.");
    }
    if (_s.tool=="pipe") return pocket_extend(_s,_point);
    if (_y<180) return pocket_hint(_s,"Choose a point below the surface.");
    if (_s.tool=="scan") {
        if (_s.scansRemaining<=0) return pocket_hint(_s,"Scan used. Retry restores one scan and keeps your map.");
        _s.scansRemaining--;
        array_push(_s.scans,{x:_x,y:_y,radius:72});pocket_reveal(_s,_x,_y,72,"scan");
        _s.message="Scan saved. Blue is ice. Dark stone blocks pipes.";pocket_refresh(_s);return {handled:true,action:"scanned"};
    }
    return pocket_extend(_s,_point);
}
function pocket_update(_s,_dt,_input={}) {
    if (_s.paused || _s.exitRequested || !pocket_finite(_dt) || _dt<=0) return _s;
    _dt=min(_dt,.25);_s.time=pocket_clean(_s.time+_dt);
    var _pointer=undefined,_valid=false;
    if (variable_struct_exists(_input,"pointer")) _pointer=_input.pointer;
    if (is_struct(_pointer) && variable_struct_exists(_pointer,"x") && variable_struct_exists(_pointer,"y")) _valid=pocket_finite(_pointer.x) && pocket_finite(_pointer.y);
    if (_valid) {
        var _moved=!_s.lastPointer.valid || _pointer.x!=_s.lastPointer.x || _pointer.y!=_s.lastPointer.y;
        if (_moved || pocket_flag(_pointer,"pressed")) _s.cursor={x:clamp(_pointer.x,24,936),y:clamp(_pointer.y,96,505)};
        _s.lastPointer={valid:true,x:_pointer.x,y:_pointer.y};
    }
    var _dx=pocket_flag(_input,"right")-pocket_flag(_input,"left"),_dy=pocket_flag(_input,"down")-pocket_flag(_input,"up");
    var _scale=max(1,sqrt(_dx*_dx+_dy*_dy));
    _s.cursor.x=clamp(_s.cursor.x+_dx/_scale*240*_dt,24,936);_s.cursor.y=clamp(_s.cursor.y+_dy/_scale*240*_dt,96,505);
    var _press=pocket_flag(_input,"interact"),_pointerPress=_valid && pocket_flag(_pointer,"pressed");
    if (_pointerPress && !_s.pointerHeld) pocket_interact(_s,_s.cursor);
    else if (_press && !_s.interactionHeld) {if (_s.collected>=_s.goal-0.0000001) pocket_leave(_s);else pocket_interact(_s,_s.cursor);}
    _s.pointerHeld=_pointerPress;_s.interactionHeld=_press;if (_s.exitRequested) return _s;
    if (_s.activeBore!=-1) {
        var _p=_s.pipes[_s.activeBore];_p.progress=min(1,_p.progress+160*_dt/_p.length);
        pocket_reveal(_s,_p.x1+(_p.x2-_p.x1)*_p.progress,_p.y1+(_p.y2-_p.y1)*_p.progress,26,"bore");
        if (_p.progress>=1) {
            _s.nodes[_p.to].drilled=true;_s.selectedNode=_p.to;_s.activeBore=-1;
            if (_p.blocked) {
                for (var _i=0;_i<array_length(_s.rocks);_i++) if (_s.rocks[_i].id==_p.rockId) _s.rocks[_i].known=true;
                _s.message="Stone stopped the drill. Branch around it. Your map remembers.";
            }
            for (var _i=0;_i<array_length(_s.pockets);_i++) {
                var _deposit=_s.pockets[_i];if (pocket_contact({x:_p.x1,y:_p.y1},{x:_p.x2,y:_p.y2},_deposit)!=-1) {_deposit.known=true;_deposit.connected=true;}
            }
        }
    }
    var _connected=[],_rigs=0,_total=0;
    for (var _i=0;_i<array_length(_s.nodes);_i++) if (_s.nodes[_i].rig) _rigs++;
    for (var _i=0;_i<array_length(_s.pockets);_i++) {
        var _deposit=_s.pockets[_i];if (_deposit.connected && _deposit.remaining>0.0000001) {array_push(_connected,_deposit);_total+=_deposit.remaining;}
    }
    var _flow=min(_s.power,_s.goal-_s.collected,_rigs*.8*_dt,_total),_extracted=_flow;
    for (var _i=0;_i<array_length(_connected) && _flow>0.0000001;_i++) {
        var _deposit=_connected[_i],_amount=min(_deposit.remaining,_flow/(array_length(_connected)-_i));
        _deposit.remaining=pocket_clean(_deposit.remaining-_amount);_flow-=_amount;
    }
    var _used=pocket_clean(_extracted-_flow);_s.collected=pocket_clean(_s.collected+_used);_s.power=pocket_clean(_s.power-_used);
    pocket_refresh(_s);return _s;
}
