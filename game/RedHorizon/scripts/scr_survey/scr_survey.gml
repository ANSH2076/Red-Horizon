/// Direct drone inputs around the unchanged imported exploration model.
function rh_survey_begin(_c,_route){
    var _rules=variable_struct_get(_c.config.routes,_route);if(_c.resources.battery<_rules.batteryCost){explore__say(_c,"Recharge the drone first. The crew can hand-crank without base power.");return;}
    _c.route=_route;_c.flags.exploreLongRoute=_route=="long";_c.phase="surveying";_c.process=undefined;_c.drone={x:150,y:400,target:undefined};_c.landmarks=[];
    var _points=_route=="short"?[{x:260,y:200},{x:490,y:315},{x:755,y:225}]:[{x:220,y:185},{x:445,y:250},{x:765,y:165},{x:825,y:405},{x:490,y:445}];
    for(var _i=0;_i<array_length(_points);++_i)array_push(_c.landmarks,{id:_route+"-"+string(_i+1),x:_points[_i].x,y:_points[_i].y,scanned:false});
    _c.surveyBatterySpent=0;_c.surveyProgress=0;_c.surveyHeld=true;_c.needsDroneControls=true;explore__say(_c,"Pilot the drone. Press E near each marker, or click a marker to fly there and scan.");
}
function rh_survey_scan(_c){
    var _point=undefined,_count=0;for(var _i=0;_i<array_length(_c.landmarks);++_i){var _p=_c.landmarks[_i];if(_p.scanned)_count++;else if(is_undefined(_point) && point_distance(_c.drone.x,_c.drone.y,_p.x,_p.y)<=36)_point=_p;}
    if(is_undefined(_point))return;
    _count++;var _rules=variable_struct_get(_c.config.routes,_c.route),_spent=_count*_rules.batteryCost/array_length(_c.landmarks),_cost=_spent-_c.surveyBatterySpent;
    if(_c.resources.battery+.00000001<_cost){explore__say(_c,"Return to the recharge pad. The crew can recharge without base power.");return;}
    _c.resources.battery=max(0,_c.resources.battery-_cost);_c.surveyBatterySpent=_spent;_point.scanned=true;_point.scannedAt=_c.time;
    _c.scanFeedback={pointId:_point.id,x:_point.x,y:_point.y,droneX:_c.drone.x,droneY:_c.drone.y,startedAt:_c.time};
    _c.surveyProgress=_count/array_length(_c.landmarks);_c.checkpoint="survey-scan-"+string(_count);explore__say(_c,"Landmark "+string(_count)+" of "+string(array_length(_c.landmarks))+" recorded.");
    if(_count==array_length(_c.landmarks)){_c.phase="sampling";_c.needsDroneControls=false;_c.drone.target=undefined;_c.resources.scienceScore+=_rules.scienceReward;_c.checkpoint="survey-complete";explore__say(_c,"Survey complete. Return to the sample station and protect the dust sample.");}
}
function rh_survey_update(_c,_dt,_input,_player){
    explore_update(_c,_dt,{},_player);if(_c.phase!="surveying")return;
    if(!is_struct(_c.process)){
        var _d=min(_dt,_c.config.maxFrameSeconds),_drone=_c.drone,_dx=real(pocket_flag(_input,"right"))-real(pocket_flag(_input,"left")),_dy=real(pocket_flag(_input,"down"))-real(pocket_flag(_input,"up"));
        var _pointer=variable_struct_exists(_input,"pointer")?_input.pointer:undefined;
        if(!is_struct(_pointer) || !pocket_flag(_pointer,"pressed"))_pointer=pocket_flag(_input,"shoot") && variable_struct_exists(_input,"aim")?_input.aim:undefined;
        if(is_struct(_pointer) && variable_struct_exists(_pointer,"x") && variable_struct_exists(_pointer,"y") && pocket_finite(_pointer.x) && pocket_finite(_pointer.y))_drone.target={x:clamp(_pointer.x,60,900),y:clamp(_pointer.y,135,480)};
        if(_dx!=0 || _dy!=0){_drone.target=undefined;var _len=sqrt(_dx*_dx+_dy*_dy);_drone.x+=_dx/_len*180*_d;_drone.y+=_dy/_len*180*_d;}
        else if(is_struct(_drone.target)){var _distance=point_distance(_drone.x,_drone.y,_drone.target.x,_drone.target.y),_travel=min(_distance,180*_d);
            if(_distance>0){_drone.x+=(_drone.target.x-_drone.x)/_distance*_travel;_drone.y+=(_drone.target.y-_drone.y)/_distance*_travel;}if(_distance<=180*_d){_drone.target=undefined;rh_survey_scan(_c);}}
        _drone.x=clamp(_drone.x,60,900);_drone.y=clamp(_drone.y,135,480);
        var _pressed=pocket_flag(_input,"interact") && !_c.surveyHeld;_c.surveyHeld=pocket_flag(_input,"interact") || pocket_flag(_input,"use");
        if(_pressed && _c.phase=="surveying"){
            var _remaining=variable_struct_get(_c.config.routes,_c.route).batteryCost-_c.surveyBatterySpent;
            if(point_distance(_drone.x,_drone.y,150,400)<=36 && _c.resources.battery<_remaining){
                var _powered=_c.resources.power>=_c.config.charge.powerCost;if(_powered)_c.resources.power-=_c.config.charge.powerCost;else _c.flags.exploreManualRechargeUsed=true;
                _c.process={kind:"charge",progress:0,duration:_powered?_c.config.charge.poweredDuration:_c.config.charge.manualDuration};_drone.target=undefined;
            }else rh_survey_scan(_c);
        }
    }
    if(_c.phase!="surveying"){_c.needsDroneControls=false;explore__cue(_c,_player);return;}
    _c.needsDroneControls=true;_c.targetId="";_c.prompt={key:"E",label:is_struct(_c.process)?"Charging drone":"Fly to a marker and scan",x:_c.drone.x,y:_c.drone.y-55};
}
function rh_survey_draw(_s){
    var _c=_s.chapter;draw_clear(rh_color($6f5146));rh_box(50,125,860,360,$9b7354);
    for(var _i=0;_i<70;++_i)rh_box(60+(_i*127 mod 840),137+(_i*61 mod 330),3+_i mod 11,2+_i mod 4,$75523f);
    rh_box(120,380,62,35,$3b6670);rh_text(97,427,"RECHARGE",$d8e3cf,.5);
    for(var _i=0;_i<array_length(_c.landmarks);++_i){var _p=_c.landmarks[_i];draw_set_color(rh_color(_p.scanned?$9ed5b8:$f1ce87));draw_circle(_p.x,_p.y,36,true);draw_circle(_p.x,_p.y,8,false);draw_set_halign(fa_center);rh_text(_p.x,_p.y-54,_p.scanned?"RECORDED":"SCAN "+string(_i+1),$e8e4c7,.55);draw_set_halign(fa_left);}
    var _d=_c.drone;rh_box(_d.x-18,_d.y-10,36,20,$d1d5ba);rh_box(_d.x-10,_d.y-6,20,11,$305668);draw_set_color(rh_color($d5e3c9));
    for(var _i=0;_i<4;++_i){var _ox=_i mod 2==0?-30:30,_oy=_i<2?-18:18;draw_line(_d.x,_d.y,_d.x+_ox,_d.y+_oy);draw_ellipse(_d.x+_ox-13,_d.y+_oy-4,_d.x+_ox+13,_d.y+_oy+4,true);}
    if(variable_struct_exists(_c,"scanFeedback") && _c.time-_c.scanFeedback.startedAt<.6){var _p=_c.scanFeedback;draw_set_color(rh_color($c1ead9));draw_circle(_p.x,_p.y,24+35*clamp((_c.time-_p.startedAt)/.6,0,1),true);}
    rh_native_meter(710,80,"DRONE BATTERY",_c.resources.battery,$bbdbba);rh_text(80,80,"Pilot the drone / scan each marker",$eedabb,.65);
    rh_text(90,493,"WASD or arrows + E / Enter. Or click a marker to fly there.",$e6dec6,.6);
}
