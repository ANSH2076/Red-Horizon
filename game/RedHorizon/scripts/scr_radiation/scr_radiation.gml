/// Qualitative training alert. No astronaut dose, shielding multiplier or health meter.
function rh_radiation_objects(){return {monitor:{x:150,y:170},window:{x:355,y:155},workshop:{x:350,y:365},shelter:{x:625,y:315},mira:{x:150,y:365},nia:{x:440,y:440},ari:{x:810,y:425},vent:{x:815,y:175},headcount:{x:700,y:250},status:{x:655,y:145},exit:{x:880,y:470}};}
function rh_radiation_monitor_targets(){return {monitor:{x:93,y:122,w:114,h:89,reach:90},status:{x:607,y:109,w:96,h:78,reach:100}};}
function rh_radiation_point(_p){
    if(!is_struct(_p))return false;
    if(!variable_struct_exists(_p,"x") || !variable_struct_exists(_p,"y"))return false;
    return pocket_finite(_p.x) && pocket_finite(_p.y);
}
function rh_radiation_inside(_p){return rh_radiation_point(_p) && _p.x>=585 && _p.x<=885 && _p.y>=95 && _p.y<=330;}
function rh_radiation_crew_inside(_s){for(var _i=0;_i<array_length(_s.crew);++_i){var _c=_s.crew[_i];if(!_c.called || !_c.arrived || !rh_radiation_inside(_c))return false;}return true;}
function rh_radiation_prepared(_s){return _s.monitorRead && _s.shelterChosen && rh_radiation_crew_inside(_s) && _s.ventilationChecked && _s.ventilationOn;}
function rh_radiation_say(_s,_text,_priority=false){_s.message=_text;_s.messageTime=_priority?6:4;_s.messagePriority=_priority;}
function rh_radiation_discover(_s,_id){if(!array_contains(_s.discoveries,_id))array_push(_s.discoveries,_id);}
function rh_radiation_available(_s,_id){
    if(_s.allClearRead)return _id=="exit";
    if(_id=="monitor")return !_s.monitorRead;
    if(_id=="status")return _s.shelterChosen && !_s.allClearRead;
    if(_id=="headcount")return !_s.headcountConfirmed;
    if(_id=="shelter")return !_s.shelterChosen;
    if(_id=="vent")return !_s.ventilationChecked || !_s.ventilationOn;
    for(var _i=0;_i<array_length(_s.crew);++_i)if(_s.crew[_i].id==_id && _s.crew[_i].called)return false;
    return true;
}
function rh_radiation_within_reach(_p,_id){
    if(!rh_radiation_point(_p))return false;
    var _objects=rh_radiation_objects(),_o=variable_struct_get(_objects,_id),_reach=_id=="monitor"?90:(_id=="status"?100:60);
    return point_distance(_p.x,_p.y,_o.x,_o.y)<=_reach;
}
function rh_radiation_nearest(_s,_p){
    if(!rh_radiation_point(_p))return "";
    var _required=!_s.monitorRead?"monitor":((_s.headcountConfirmed && !_s.allClearRead)?"status":"");
    if(_required!="" && rh_radiation_available(_s,_required) && rh_radiation_within_reach(_p,_required))return _required;
    var _objects=rh_radiation_objects(),_ids=["monitor","window","workshop","shelter","mira","nia","ari","vent","headcount","status","exit"],_best="",_distance=1000000000;
    for(var _i=0;_i<array_length(_ids);++_i){var _id=_ids[_i];
        if(!rh_radiation_available(_s,_id) || !rh_radiation_within_reach(_p,_id))continue;
        var _o=variable_struct_get(_objects,_id),_d=point_distance(_o.x,_o.y,_p.x,_p.y);
        if(_best=="" || _d<_distance){_distance=_d;_best=_id;}
    }return _best;
}
function rh_radiation_refresh(_s,_player=undefined){
    _s.sheltered=rh_radiation_inside(_player);_s.precautionsReady=rh_radiation_prepared(_s) && _s.headcountConfirmed;
    if(_s.complete){_s.phase="complete";_s.target="";_s.prompt=undefined;return _s;}
    if(!_s.monitorRead){_s.phase="inspect";_s.objective="Read the local particle monitor.";_s.target="monitor";}
    else if(!_s.shelterChosen){_s.phase="shelter";_s.objective="Find our planned protected storm room.";_s.target="shelter";}
    else if(!rh_radiation_crew_inside(_s)){
        _s.phase="crew";_s.target="vent";_s.objective="Crew on the way. Meet Jack at the air fan.";
        for(var _i=0;_i<array_length(_s.crew);++_i)if(!_s.crew[_i].called){_s.target=_s.crew[_i].id;_s.objective="Bring "+_s.crew[_i].name+" to the storm room. Everyone comes inside.";break;}
    }else if(!_s.ventilationChecked || !_s.ventilationOn){_s.phase="systems";_s.objective="Keep sealed-cabin air circulation running.";_s.target="vent";}
    else if(!_s.headcountConfirmed){_s.phase="systems";_s.objective="Join everyone inside. Confirm the crew check.";_s.target="headcount";}
    else if(!_s.alertEnded){_s.phase="waiting";_s.objective=_s.sheltered?"Stay together. The local monitor is still watching.":"Come back inside while the local alert continues.";_s.target=_s.sheltered?"status":"headcount";}
    else if(!_s.allClearRead){_s.phase="all-clear";_s.objective="The local monitor changed. Read its all-clear.";_s.target="status";}
    else{_s.phase="all-clear";_s.objective="Walk through the glowing ice-supply hatch.";_s.target="exit";}
    var _id=rh_radiation_nearest(_s,_player),_objects=rh_radiation_objects();_s.prompt=undefined;
    if(_id!="" && !_s.allClearRead){
        var _labels={monitor:"Read particle monitor",window:"Check lookout room",workshop:"Check workshop",shelter:"Choose storm room",vent:"Keep air circulating",headcount:"Confirm everyone inside",status:"Check local monitor",exit:"Finish the crew alert",mira:"Bring Emma inside",nia:"Bring Chloe inside",ari:"Bring Noah inside"};
        if(_s.allClearRead)_labels.exit="Continue to ice supplies";if(_s.alertEnded)_labels.status="Read local all-clear";
        var _o=variable_struct_get(_objects,_id);_s.prompt={key:"E",label:variable_struct_get(_labels,_id),x:_o.x,y:_o.y-60};
    }return _s;
}
function rh_radiation_create(){
    return rh_radiation_refresh({phase:"inspect",paused:false,time:0,checkpoint:"arrival",complete:false,pointerHeld:false,monitorRead:false,shelterChosen:false,ventilationOn:true,ventilationChecked:false,headcountConfirmed:false,waitTime:0,alertStatus:"unread",alertEnded:false,allClearRead:false,sheltered:false,precautionsReady:false,
        crew:[{id:"mira",name:"Emma",suit:$d6c9ad,x:150,y:365,target:{x:630,y:230},called:false,arrived:false,route:0},
            {id:"nia",name:"Chloe",suit:$a8c4a2,x:440,y:440,target:{x:705,y:285},called:false,arrived:false,route:0},
            {id:"ari",name:"Noah",suit:$a9c9d0,x:810,y:425,target:{x:780,y:250},called:false,arrived:false,route:0},
            {id:"leo",name:"Jack",suit:$e6ad83,x:850,y:280,target:{x:850,y:280},called:true,arrived:true,route:0}],
        flags:{radiationShelterChosen:false,radiationCrewGathered:false,radiationVentilationKept:false,radiationAlertResolved:false,radiationMissionComplete:false},discoveries:[],target:"monitor",objective:"",prompt:undefined,
        message:"SIMULATED PARTICLE ALERT. Read the local monitor. This is separate from the dusty panels.",messageTime:4,messagePriority:false});
}
function rh_radiation_interact(_s,_p){
    return rh_radiation_interact_object(_s,_p,rh_radiation_nearest(_s,_p));
}
function rh_radiation_interact_object(_s,_p,_id){
    if(_s.paused || _s.complete || _id=="")return "";var _action="hint";
    if(_id=="monitor"){
        if(!_s.monitorRead){_s.monitorRead=true;_s.alertStatus="elevated";_s.checkpoint="monitor-read";_action="monitor-read";rh_radiation_discover(_s,"rad-particles");rh_radiation_say(_s,"Noah: This simulated local particle alert is separate from the dust. Find our planned storm room.");}
        else rh_radiation_say(_s,"Local particle alert, not a dust warning. An archived solar flare is context, not a Mars forecast.");
    }else if(!_s.monitorRead)rh_radiation_say(_s,"Read the local particle monitor first. The view outside cannot replace its evidence.",true);
    else if(_id=="window"){_action="wrong-room";rh_radiation_say(_s,"Emma: A clear view is not shielding. Use our planned storm room, with water and supplies around it.",true);}
    else if(_id=="workshop"){_action="wrong-room";rh_radiation_say(_s,"Jack: This open work bay is not our planned protected room. Follow the STORM ROOM sign.",true);}
    else if(_id=="shelter"){
        if(!_s.shelterChosen){_s.shelterChosen=true;_s.flags.radiationShelterChosen=true;_s.checkpoint="shelter-chosen";_action="shelter-chosen";rh_radiation_discover(_s,"rad-shelter");rh_radiation_say(_s,"Emma: Our planned storm room has shielding around it. Bring everyone inside. Jack is already helping.");}
        else rh_radiation_say(_s,"This is our planned protected room. Its water and supplies are part of the shelter design.");
    }else if(!_s.shelterChosen)rh_radiation_say(_s,"Choose the planned storm room first so the crew knows where to gather.",true);
    else if(array_contains(["mira","nia","ari"],_id)){
        for(var _i=0;_i<array_length(_s.crew);++_i)if(_s.crew[_i].id==_id && !_s.crew[_i].called){_s.crew[_i].called=true;_action="crew-called";rh_radiation_say(_s,_s.crew[_i].name+": Coming with you. We will meet inside the storm room.");}
    }else if(_id=="vent"){
        if(!_s.ventilationChecked || !_s.ventilationOn){_s.ventilationOn=true;_s.ventilationChecked=true;_s.flags.radiationVentilationKept=true;_action="ventilation-kept";rh_radiation_discover(_s,"rad-ventilation");rh_radiation_say(_s,"Jack: Fan and cabin air cleaner stay on. The fan mixes cabin air; the cleaner removes breathed-out carbon dioxide.");}
        else rh_radiation_say(_s,"Jack: Fan and air cleaner stay ON. The fan moves sealed cabin air, not outside Mars air.");
    }else if(_id=="headcount"){
        var _missing="";for(var _i=0;_i<array_length(_s.crew);++_i)if(!_s.crew[_i].called){_missing=_s.crew[_i].name;break;}
        if(_missing!="")rh_radiation_say(_s,"Emma: We still need "+_missing+". Go together. Everyone belongs in the storm room.",true);
        else if(!rh_radiation_crew_inside(_s))rh_radiation_say(_s,"Emma: Our friends are still walking in. Watch them reach the storm room before the crew check.",true);
        else if(!_s.ventilationChecked || !_s.ventilationOn)rh_radiation_say(_s,"Jack: Check that cabin air circulation stays ON before we settle in.",true);
        else if(!rh_radiation_inside(_p))rh_radiation_say(_s,"Emma: You are part of the crew too. Step inside the storm room for our check.",true);
        else if(!_s.headcountConfirmed){_s.headcountConfirmed=true;_s.checkpoint="headcount-confirmed";_action="headcount-confirmed";rh_radiation_say(_s,"Emma: Everyone is here and the fan is on. Stay together while the local monitor watches. Time is shortened for play.");}
        else rh_radiation_say(_s,"Emma: Everyone is accounted for. Let the local particle monitor guide us.");
    }else if(_id=="status"){
        if(!rh_radiation_prepared(_s) || !_s.headcountConfirmed)rh_radiation_say(_s,"Confirm everyone inside and check the cabin fan first.",true);
        else if(!_s.alertEnded)rh_radiation_say(_s,_s.waitTime<4?"Local monitor: the simulated alert continues. Stay together. We shorten this wait for our story.":"Local monitor: the simulated alert is easing. Stay inside until its all-clear.");
        else if(!rh_radiation_inside(_p))rh_radiation_say(_s,"Read the monitor from inside with the crew.",true);
        else if(!_s.allClearRead){_s.allClearRead=true;_s.flags.radiationAlertResolved=true;_s.checkpoint="all-clear";_action="all-clear-read";rh_radiation_say(_s,"The simulated particle alert has ended. Background space radiation remains.");}
        else rh_radiation_say(_s,"The simulated particle alert has ended. Background space radiation remains.");
    }else if(_id=="exit"){
        if(rh_radiation_prepared(_s) && _s.headcountConfirmed && _s.alertEnded && _s.allClearRead){_s.complete=true;_s.flags.radiationMissionComplete=true;_s.checkpoint="complete";_action="complete";rh_radiation_say(_s,"Emma: Evidence, a planned shelter, every crewmate and moving cabin air. We looked after each other.");}
        else rh_radiation_say(_s,!_s.headcountConfirmed?"Bring everyone inside, keep air circulation on, then confirm the crew check.":"Read the local monitor all-clear before leaving for the ice supplies.",true);
    }
    rh_radiation_refresh(_s,_p);return _action;
}
function rh_radiation_update(_s,_dt,_player,_input=undefined){
    if(_s.paused || _s.complete || !pocket_finite(_dt) || _dt<=0)return _s;
    var _d=min(_dt,.1);_s.time=(_s.time+_d) mod 120;_s.messageTime=max(0,_s.messageTime-_d);
    if(_s.messageTime<=0)_s.messagePriority=false;
    for(var _i=0;_i<array_length(_s.crew);++_i){var _c=_s.crew[_i];if(!_c.called || _c.arrived)continue;
        var _target=_c.route==0?{x:625,y:315}:_c.target,_distance=point_distance(_c.x,_c.y,_target.x,_target.y),_step=92*_d;
        if(_distance<=_step){_c.x=_target.x;_c.y=_target.y;if(_c.route==0)_c.route=1;else _c.arrived=true;}
        else{_c.x+=(_target.x-_c.x)/_distance*_step;_c.y+=(_target.y-_c.y)/_distance*_step;}
    }
    if(rh_radiation_crew_inside(_s) && !_s.flags.radiationCrewGathered){_s.flags.radiationCrewGathered=true;_s.checkpoint="crew-inside";rh_radiation_say(_s,"Emma: Everyone has reached the storm room. Check the fan, then join us for the crew check.");}
    if(!_s.ventilationOn && _s.headcountConfirmed){_s.ventilationChecked=false;_s.headcountConfirmed=false;_s.waitTime=0;_s.alertEnded=false;_s.allClearRead=false;_s.flags.radiationAlertResolved=false;_s.alertStatus="elevated";rh_radiation_say(_s,"Jack: Cabin air must keep moving. Restore the fan, then check everyone together again.",true);}
    if(rh_radiation_prepared(_s) && _s.headcountConfirmed && rh_radiation_inside(_player) && !_s.alertEnded){
        _s.waitTime=min(8,_s.waitTime+_d);_s.alertStatus=_s.waitTime<4?"elevated":"easing";
        if(_s.waitTime>=8-.00000001){_s.waitTime=8;_s.alertEnded=true;_s.alertStatus="ended";_s.checkpoint="alert-ended";rh_radiation_say(_s,"Noah: The local monitor changed to ALL-CLEAR. Read it with us before leaving the storm room.");}
    }
    var _pointer=undefined,_pressed=false;
    if(is_struct(_input) && variable_struct_exists(_input,"pointer"))_pointer=_input.pointer;
    if(rh_radiation_point(_pointer) && variable_struct_exists(_pointer,"pressed"))_pressed=_pointer.pressed;
    if(!variable_struct_exists(_s,"pointerHeld"))_s.pointerHeld=false;
    if(_pressed && !_s.pointerHeld){
        var _targets=rh_radiation_monitor_targets(),_ids=["monitor","status"];
        for(var _i=0;_i<2;++_i){var _id=_ids[_i],_box=variable_struct_get(_targets,_id);
            if(_pointer.x>=_box.x && _pointer.x<=_box.x+_box.w && _pointer.y>=_box.y && _pointer.y<=_box.y+_box.h){
                if(rh_radiation_available(_s,_id)){
                    if(rh_radiation_within_reach(_player,_id))rh_radiation_interact_object(_s,_player,_id);
                    else rh_radiation_say(_s,"Walk close to the monitor, then click it or press E.",true);
                }break;
            }
        }
    }
    _s.pointerHeld=_pressed;
    if(_s.allClearRead && rh_radiation_point(_player) && point_distance(_player.x,_player.y,880,470)<=42)rh_radiation_interact_object(_s,_player,"exit");
    return rh_radiation_refresh(_s,_player);
}
function rh_radiation_center_text(_x,_y,_text,_color,_scale){
    draw_set_halign(fa_center);draw_set_valign(fa_middle);rh_text(_x,_y,_text,_color,_scale);draw_set_halign(fa_left);draw_set_valign(fa_top);
}
function rh_radiation_draw_monitor(_x,_y,_status,_small,_time,_label){
    var _w=_small?92:110,_h=_small?47:58,_color=_status=="ended"?$95d8ce:$edbd80;
    rh_box(_x-_w/2,_y-_h+12,_w,_h,$43586a);rh_box(_x-_w/2+7,_y-_h+19,_w-14,_h-17,$111e2b);
    draw_set_alpha(.12);for(var _i=0;_i<3;++_i)rh_box(_x-_w/2+10,_y-_h+26+_i*9,_w-20,1,$a5d4ce);draw_set_alpha(1);
    var _sweep=_x-_w/2+7+((_time*24) mod (_w-14));
    draw_set_alpha(.3);rh_box(_sweep,_y-_h+19,min(4,_x+_w/2-7-_sweep),_h-17,_color);draw_set_alpha(1);
    if(_small)rh_radiation_center_text(_x,_y-13,"LOCAL MONITOR",$c7d9d2,.4);
    else{
        draw_set_color(rh_color(_color));
        draw_line_width(_x-42,_y-9,_x-30,_y-9,2);draw_line_width(_x-30,_y-9,_x-23,_y-18,2);
        draw_line_width(_x-23,_y-18,_x-13,_y-7,2);draw_line_width(_x-13,_y-7,_x-4,_y-12,2);draw_line_width(_x-4,_y-12,_x+42,_y-12,2);
    }
    draw_set_color(rh_color(_color));draw_set_alpha(.15);draw_circle(_x+_w/2-12,_y+5,7,false);draw_set_alpha(1);draw_circle(_x+_w/2-12,_y+5,3,false);
    if(_small){rh_box(_x-48,_y+17,96,24,_status=="ended"?$315a55:$354c56);draw_set_color(rh_color(_status=="ended"?$a9d9bf:$77969a));draw_rectangle(_x-48,_y+17,_x+48,_y+41,true);}
    rh_radiation_center_text(_x,_y+29,_label,_color,_small ? .4 : .58);
}
/// Read-only drawing; monitor/status labels are fictional game feedback.
function rh_radiation_draw(_s){
    var _c=_s.chapter,_reduced=variable_struct_exists(_s,"reducedMotion") && _s.reducedMotion,_time=_reduced?0:_s.time;
    if(_c.paused && !_reduced)_time=_c.time;
    rh_campaign_room(_s,false);
    rh_box(584,100,302,231,$345d5a);rh_box(584,100,302,7,$b3c5b0);rh_box(584,100,7,212,$9ebeb0);
    rh_box(588,313,28,17,$95bbb0);rh_box(650,313,236,17,$95bbb0);
    for(var _i=0;_i<4;++_i){rh_box(594+_i*32,111,24,38,$367b8b);rh_box(600+_i*32,116,12,4,$b2d4cd);}
    rh_box(837,110,38,35,$a98e61);rh_box(843,115,26,4,$d1b68b);
    rh_text(610,302,"STORM ROOM",$d2ebd2,.65);
    rh_radiation_draw_monitor(150,170,_c.alertStatus,false,_time,_c.monitorRead?"WARNING READ":"LOCAL ALERT");
    rh_radiation_center_text(150,121,"PARTICLE MONITOR",$f0dfc3,.58);rh_radiation_center_text(150,222,"Simulated local alert",$c1d0d4,.48);
    rh_box(97,238,108,19,$435463);rh_radiation_center_text(151,248,_c.monitorRead?"EVIDENCE READ":"READ HERE",_c.monitorRead?$95d8ce:$edbd80,.44);
    rh_box(318,127,74,50,$1d384c);rh_box(322,132,66,40,$815b57);rh_text(290,192,"LOOKOUT",$d6d8c2,.65);
    rh_native_machine(350,365,"OPEN WORKSHOP");
    rh_box(790,151,50,48,$93afa7);draw_set_color(rh_color($284754));draw_circle(815,174,17,false);
    var _angle=_c.ventilationOn?_time*3.6:0;for(var _i=0;_i<3;++_i){draw_set_color(rh_color(_c.ventilationOn?$95d8ce:$a18c7b));draw_line_width(815,174,815+cos(_angle+_i*pi*2/3)*13,174+sin(_angle+_i*pi*2/3)*13,6);}
    draw_set_color(rh_color($bbd4c9));draw_circle(815,174,4,false);
    rh_text(770,205,_c.ventilationOn?"CABIN FAN ON":"CHECK FAN",_c.ventilationOn?$c1e5c4:$edbd80,.58);
    rh_box(718,141,51,38,$526d68);for(var _i=0;_i<4;++_i)rh_box(725,149+_i*7,37,2,$b9d3be);
    rh_radiation_center_text(744,190,"AIR CLEANER",$95d8ce,.4);draw_set_color(rh_color($a8cfc0));draw_line_width(769,148,815,152,4);
    rh_radiation_draw_monitor(655,145,_c.alertStatus,true,_time,_c.allClearRead?"ALL-CLEAR READ":(_c.alertEnded?"READ ALL-CLEAR":"CHECK MONITOR"));
    if(_c.alertEnded && !_c.allClearRead){var _hit=rh_radiation_monitor_targets().status;draw_set_color(rh_color($f1d39b));draw_rectangle(_hit.x,_hit.y,_hit.x+_hit.w,_hit.y+_hit.h,true);}
    draw_set_color(rh_color(_c.headcountConfirmed?$95d8ce:$91a9a2));
    if(_c.headcountConfirmed){
        draw_set_alpha(.12);draw_ellipse(665,227,735,273,false);draw_set_alpha(1);
        draw_line_width(684,249,696,259,3);draw_line_width(696,259,716,240,3);
    }
    draw_ellipse(665,227,735,273,true);rh_radiation_center_text(700,213,_c.headcountConfirmed?"CREW CHECKED":"CREW CHECK",$d5e2c5,.54);
    if(_c.phase=="waiting"){
        rh_box(482,423,283,49,$203e45);rh_radiation_center_text(623,439,_c.alertStatus=="easing"?"LOCAL ALERT EASING":"STAY TOGETHER",$edbd80,.58);
        rh_radiation_center_text(623,458,"Story time is shortened for play",$bfceca,.44);
    }else if(_c.alertEnded){
        rh_box(482,423,283,49,$254c49);rh_radiation_center_text(623,439,_c.allClearRead?"WALK TO ICE SUPPLIES >":"READ THE LOCAL MONITOR",$95d8ce,.58);
        rh_radiation_center_text(623,458,"Background space radiation remains",$cfdbce,.44);
    }
    // Restore the local hatch artwork over the generic room's door.
    rh_box(824,391,77,99,$314b55);
    if(_c.allClearRead){draw_set_alpha(.2);rh_box(838,398,66,91,$95d8ce);draw_set_alpha(1);draw_set_color(rh_color($95d8ce));draw_rectangle(838,398,904,489,true);}
    rh_box(846,405,50,78,_c.allClearRead?$3e6e61:$3c515a);rh_box(853,412,36,64,$172d36);
    draw_set_color(rh_color(_c.allClearRead?$95d8ce:$8c9998));draw_circle(871,441,8,false);draw_line_width(865,462,877,462,3);
    rh_radiation_center_text(869,498,"ICE SUPPLIES",$d5e2c5,.54);
    var _objects=rh_radiation_objects();
    if(_c.target!="" && variable_struct_exists(_objects,_c.target)){var _target=variable_struct_get(_objects,_c.target);draw_set_color(rh_color($f1dc9b));draw_triangle(_target.x-7,_target.y-61,_target.x+7,_target.y-61,_target.x,_target.y-48,false);}
    for(var _i=0;_i<array_length(_c.crew);++_i){
        var _crew=_c.crew[_i],_remaining=point_distance(_crew.x,_crew.y,_crew.target.x,_crew.target.y),_arrival=_crew.arrived?1:((_crew.called && _crew.route==1)?max(0,1-_remaining/70):0);
        if(_arrival>0){draw_set_alpha(_arrival*.23);draw_set_color(rh_color($95d8ce));draw_ellipse(_crew.x-23,_crew.y-4,_crew.x+23,_crew.y+14,false);draw_set_alpha(1);}
        rh_top_person(_crew.x,_crew.y,1,_crew.called && !_crew.arrived,_crew.suit,false,_time);
        if(_crew.arrived){draw_set_color(rh_color($a9dfc6));draw_line_width(_crew.x+15,_crew.y-23,_crew.x+19,_crew.y-19,2);draw_line_width(_crew.x+19,_crew.y-19,_crew.x+26,_crew.y-28,2);}
        rh_box(_crew.x-31,_crew.y+10,62,20,$203a45);rh_radiation_center_text(_crew.x,_crew.y+20,_crew.name,$e9e4cd,.6);
    }
    rh_top_person(_s.player.x,_s.player.y,_s.player.facing,abs(_s.player.vx)+abs(_s.player.vy)>15,$df9b72,false,_time);
    rh_text(95,80,_c.objective,$f2dfb7,.65);if(_s.messageTime<=0)rh_text(96,522,"Local training alert. Cabin air stays inside. No dose is calculated.",$c3d7c8,.55);
}
