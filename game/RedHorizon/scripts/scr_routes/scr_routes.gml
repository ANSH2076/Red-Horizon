/// Fictional boot dust / sample tracer. This model never changes resources, health or radiation dose.
function rh_route_create(_phase,_difficulty="normal"){
    var _points=[],_segments=[],_label="",_width=42,_grace=5;
    if(_difficulty=="hard"){_width=30;_grace=3;}else if(_difficulty=="extreme"){_width=20;_grace=1.7;}else _difficulty="normal";
    if(_phase=="surface"){
        _points=[{x:150,y:400},{x:280,y:420},{x:760,y:420},{x:760,y:350},{x:800,y:265}];_segments=[[0,1],[1,2],[2,3],[3,4]];_label="MARKED CARGO LANE";
    }else if(_phase=="explore"){
        _points=[{x:280,y:180},{x:700,y:180},{x:730,y:280},{x:730,y:365},{x:730,y:405},{x:485,y:405},{x:485,y:320},{x:150,y:405},{x:485,y:450},{x:850,y:450},{x:110,y:190}];
        _segments=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[5,7],[6,8],[8,9],[0,10]];_label="CLEAN SAMPLE LANE";
    }
    return {version:1,phase:_phase,difficulty:_difficulty,enabled:array_length(_segments)>0,points:_points,segments:_segments,label:_label,halfWidth:_width,grace:_grace,warningDelay:.2,recoveryRate:2,outsideTime:0,warning:false,onRoute:true,status:"clear",nearest:undefined,position:undefined,distance:0,progress:0,time:0,resetRequested:false,message:array_length(_segments)>0?"Follow the marked lane.":"",notice:"Fictional boot dust and sample tracer. No health or radiation dose calculation."};
}
function rh_route_update(_s,_dt,_p,_active=true){
    if(!_active || !_s.enabled || _s.resetRequested || !pocket_finite(_dt) || _dt<=0 || !is_struct(_p) || !pocket_finite(_p.x) || !pocket_finite(_p.y))return;
    var _best=undefined;
    for(var _i=0;_i<array_length(_s.segments);++_i){var _edge=_s.segments[_i],_a=_s.points[_edge[0]],_b=_s.points[_edge[1]],_dx=_b.x-_a.x,_dy=_b.y-_a.y,_length=_dx*_dx+_dy*_dy;
        var _t=_length>0?clamp(((_p.x-_a.x)*_dx+(_p.y-_a.y)*_dy)/_length,0,1):0,_x=_a.x+_dx*_t,_y=_a.y+_dy*_t,_distance=point_distance(_p.x,_p.y,_x,_y);
        if(is_undefined(_best) || _distance<_best.distance)_best={x:_x,y:_y,distance:_distance};
    }
    if(is_undefined(_best) || !pocket_finite(_best.distance))return;
    var _d=min(_dt,.05);_s.time=(_s.time+_d) mod 120;_s.position={x:_p.x,y:_p.y};_s.nearest={x:_best.x,y:_best.y};_s.distance=_best.distance;
    _s.onRoute=_best.distance<=_s.halfWidth+.000000001;
    _s.outsideTime=_s.onRoute?max(0,_s.outsideTime-_d*_s.recoveryRate):min(_s.grace,_s.outsideTime+_d);
    _s.warning=_s.outsideTime>=_s.warningDelay-.000000001;_s.progress=clamp(_s.outsideTime/_s.grace,0,1);
    if(_s.outsideTime>=_s.grace-.000000001){_s.outsideTime=_s.grace;_s.progress=1;_s.resetRequested=true;_s.status="restart";_s.message="Boot marks reached the game limit. Restart this marked-lane section.";}
    else if(_s.onRoute){_s.status=_s.outsideTime>0?"recovering":"clear";_s.message=_s.outsideTime>0?"Back on the lane. The fictional boot marks are clearing.":"Boots clear. Follow the marked lane.";}
    else{_s.status=_s.warning?"warning":"outside";_s.message=_s.warning?"Boot marks are building. Return to the marked lane before this section restarts.":"Step back onto the marked lane.";}
}
function rh_route_advance(_s,_dt){
    var _phase="";if(_s.phase=="surface")_phase="surface";
    if(_s.phase=="explore" && array_contains(["sampling","sealing","cleanup","report"],_s.chapter.phase))_phase="explore";
    if(_phase==""){_s.routeChallenge=undefined;return;}
    if(_s.paused || !is_undefined(_s.story))return;
    if(is_undefined(_s.routeChallenge) || _s.routeChallenge.phase!=_phase)_s.routeChallenge=rh_route_create(_phase,_s.mission.settings.difficulty);
    rh_route_update(_s.routeChallenge,_dt,_s.player);
    if(!_s.routeChallenge.resetRequested)return;
    var _resets=json_parse(json_stringify(_s.mission.routeRestarts)),_old=variable_struct_exists(_resets,_phase)?variable_struct_get(_resets,_phase):0;variable_struct_set(_resets,_phase,_old+1);
    var _copy=rh_retry(_s),_keys=variable_struct_get_names(_copy);
    for(var _i=0;_i<array_length(_keys);++_i)variable_struct_set(_s,_keys[_i],variable_struct_get(_copy,_keys[_i]));
    _s.mission.routeRestarts=_resets;_s.routeChallenge=rh_route_create(_phase,_s.mission.settings.difficulty);
    rh_message(_s,_phase=="surface"?"Dust on our boots. Back to the clean cargo route.":"Tracer reached the clean lane. Back to the sample checkpoint.");_s.messageTime=6;
}
function rh_tick(_s,_dt,_input){
    if(_s.paused || !is_undefined(_s.story) || _s.phase=="title" || !pocket_finite(_dt) || _dt<=0)return;
    if(rh_station_advance(_s,_dt,_input))return;rh_tick_model(_s,_dt,_input);if(is_struct(_s.stationChallenge))return;rh_route_advance(_s,min(_dt,.05));
}
function rh_campaign_tick(_s,_dt,_input){
    if(_s.paused || !is_undefined(_s.story) || !pocket_finite(_dt) || _dt<=0)return;
    if(rh_station_advance(_s,_dt,_input))return;
    if(_s.phase=="solar" && is_struct(_s.chapter.repair)){rh_solar_board_update(_s,_input,_dt);return;}
    rh_campaign_tick_model(_s,_dt,_input);if(is_struct(_s.stationChallenge))return;rh_route_advance(_s,min(_dt,.05));
}
function rh_route_draw(_s){
    var _r=_s.routeChallenge;if(is_undefined(_r) || !_r.enabled)return;
    for(var _i=0;_i<array_length(_r.segments);++_i){var _edge=_r.segments[_i],_a=_r.points[_edge[0]],_b=_r.points[_edge[1]],_dx=_b.x-_a.x,_dy=_b.y-_a.y,_len=max(1,point_distance(_a.x,_a.y,_b.x,_b.y)),_ox=-_dy/_len*_r.halfWidth,_oy=_dx/_len*_r.halfWidth;
        draw_set_color(rh_color($87d3d0));draw_set_alpha(.13);draw_line_width(_a.x,_a.y,_b.x,_b.y,_r.halfWidth*2);
        draw_set_alpha(.65);draw_line(_a.x+_ox,_a.y+_oy,_b.x+_ox,_b.y+_oy);draw_line(_a.x-_ox,_a.y-_oy,_b.x-_ox,_b.y-_oy);
        var _x=(_a.x+_b.x)/2,_y=(_a.y+_b.y)/2;draw_triangle(_x+_dx/_len*8,_y+_dy/_len*8,_x-_dx/_len*5+_dy/_len*4,_y-_dy/_len*5-_dx/_len*4,_x-_dx/_len*5-_dy/_len*4,_y-_dy/_len*5+_dx/_len*4,false);
    }
    draw_set_alpha(1);rh_text(100,82,_r.label,$99d9d1,.6);
    if(is_struct(_r.position) && (_r.warning || _r.outsideTime>0)){
        var _x=_r.position.x,_y=_r.position.y+7;draw_set_color(rh_color($283c45));draw_circle(_x,_y,22,true);draw_set_color(rh_color(_r.onRoute?$9bd9bf:$edb77b));
        var _lastX=_x,_lastY=_y-22;
        for(var _i=1;_i<=36*_r.progress;++_i){var _angle=-pi/2+_i/36*pi*2,_px=_x+cos(_angle)*22,_py=_y+sin(_angle)*22;draw_line_width(_lastX,_lastY,_px,_py,3);_lastX=_px;_lastY=_py;}
        if(!_r.onRoute && is_struct(_r.nearest))draw_line(_x,_y,_r.nearest.x,_r.nearest.y);
        draw_set_halign(fa_center);rh_text(_x,_y-69,_r.onRoute?"CLEARING":"RETURN TO LANE",$f2d69e,.55);draw_set_halign(fa_left);
    }
}
