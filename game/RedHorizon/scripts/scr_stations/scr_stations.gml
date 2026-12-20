/// Original fictional training puzzles. No time-only repair, radio measurement or diagnosis.
function rh_station_create(_kind,_options={}){
    var _title="";switch(_kind){case "cables":_title="Connect the leads";break;case "filter":_title="Fit the filter";break;case "seal":_title="Seal the seam";break;case "signal":_title="Find a clear signal";break;case "inverter":_title="Restore the essential circuit";break;case "meal":_title="Dinner with our crew";break;case "grow":_title="Help our seedlings grow";break;case "relay":_title="Our relay, up there";break;default:throw "Unknown station task";}
    if(variable_struct_exists(_options,"title"))_title=_options.title;
    var _offset=0;if(variable_struct_exists(_options,"seed") && (is_real(_options.seed) || is_int64(_options.seed)) && !is_nan(_options.seed) && !is_infinity(_options.seed))_offset=floor(abs(_options.seed)) mod 3;
    var _order=[2,0,1],_targets=[2,4,1],_rotatedOrder=[],_rotatedTargets=[];for(var _i=0;_i<3;++_i){array_push(_rotatedOrder,_order[(_i+_offset) mod 3]);array_push(_rotatedTargets,_targets[(_i+_offset) mod 3]);}
    var _difficulty=variable_struct_exists(_options,"difficulty")?_options.difficulty:"normal";if(!array_contains(["normal","hard","extreme"],_difficulty))_difficulty="normal";
    var _c={kind:_kind,title:_title,difficulty:_difficulty,variant:variable_struct_exists(_options,"variant")?_options.variant:"equipment",completed:false,progress:0,mistakes:0,feedback:"",feedbackTime:0,time:0,paused:false,
        cursor:{x:280,y:190},row:0,side:0,column:0,navTime:0,selected:-1,order:_rotatedOrder,links:[-1,-1,-1],targets:_rotatedTargets,values:[0,0,0],latched:[false,false,false],
        points:[{x:290,y:300+(_offset-1)*30},{x:390,y:230+(_offset-1)*30},{x:490,y:330+(_offset-1)*30},{x:590,y:250+(_offset-1)*30},{x:690,y:310+(_offset-1)*30}],completedSteps:[],target:{x:650,y:235},channel:0,targetChannel:2,steady:0};
    if(_kind=="seal"){if(_difficulty=="normal")_c.points=[{x:320,y:310},{x:480,y:300},{x:640,y:310}];_c.brushRadius=_difficulty=="normal"?58:(_difficulty=="hard"?44:34);}
    if(_kind=="inverter"){_c.faultBranch=_offset;_c.isolated=false;_c.busClosed=false;}
    if(_kind=="meal"){_c.served=[false,false,false];_c.crewIds=["mira","nia","ari"];}
    if(_kind=="grow"){_c.phase="water";_c.watered=[false,false,false];_c.lightX=260;_c.plantGrowth=0;_c.alignedTime=0;_c.pour={index:-1,time:0};_c.lightTolerance=_difficulty=="normal"?65:(_difficulty=="hard"?45:30);}
    if(_kind=="relay"){_c.cursor={x:380,y:340};_c.desired={x:380,y:340};_c.target={x:665,y:195};_c.feedback="Aim the dish at the relay.";_c.feedbackTime=4;}
    return _c;
}
function rh_station_feedback(_c,_text,_wrong=false){_c.feedback=_text;_c.feedbackTime=1.4;if(_wrong)_c.mistakes++;}
function rh_station_latch(_c){var _i=_c.column;if(_c.latched[_i])return;if(_c.values[_i]==_c.targets[_i]){_c.latched[_i]=true;rh_station_feedback(_c,"Latched!");}else rh_station_feedback(_c,"Line up the green marks.",true);}
function rh_station_segment(_p,_a,_b){var _dx=_b.x-_a.x,_dy=_b.y-_a.y,_length=_dx*_dx+_dy*_dy,_t=_length>0?clamp(((_p.x-_a.x)*_dx+(_p.y-_a.y)*_dy)/_length,0,1):0;return point_distance(_p.x,_p.y,_a.x+_dx*_t,_a.y+_dy*_t);}
function rh_station_update(_c,_dt,_input={}){
    if(_c.paused || _c.completed || !pocket_finite(_dt) || _dt<=0)return;
    var _d=min(_dt,.05);_c.time+=_d;_c.feedbackTime=max(0,_c.feedbackTime-_d);_c.navTime=max(0,_c.navTime-_d);
    var _dx=real(pocket_flag(_input,"right"))-real(pocket_flag(_input,"left")),_dy=real(pocket_flag(_input,"down"))-real(pocket_flag(_input,"up"));
    var _p=variable_struct_exists(_input,"pointer")?_input.pointer:undefined,_previous={x:_c.cursor.x,y:_c.cursor.y};
    var _valid=is_struct(_p) && pocket_finite(_p.x) && pocket_finite(_p.y) && _p.x>=0 && _p.x<=960 && _p.y>=0 && _p.y<=540,_click=_valid && pocket_flag(_p,"pressed"),_held=_valid && (pocket_flag(_p,"held") || pocket_flag(_p,"down"));
    if(_c.kind=="relay"){
        if(_click){_c.desired.x=clamp(_p.x,100,860);_c.desired.y=clamp(_p.y,125,410);}
        if(_dx!=0 || _dy!=0){_c.desired.x=clamp(_c.desired.x+_dx*220*_d,100,860);_c.desired.y=clamp(_c.desired.y+_dy*220*_d,125,410);}
        var _x=_c.desired.x-_c.cursor.x,_y=_c.desired.y-_c.cursor.y,_len=sqrt(_x*_x+_y*_y),_move=min(_len,300*_d);if(_len>0){_c.cursor.x+=_x/_len*_move;_c.cursor.y+=_y/_len*_move;}
        _c.steady=point_distance(_c.cursor.x,_c.cursor.y,_c.target.x,_c.target.y)<=48?min(.55,_c.steady+_d):0;_c.progress=_c.steady/.55;
        if(_c.progress>=1-.00000001){_c.progress=1;_c.completed=true;_c.feedback="Relay locked. Earth can hear us.";}return;
    }
    if(_c.kind=="grow" && _c.pour.time>0)_c.pour.time=max(0,_c.pour.time-_d);
    if(_c.kind=="signal" || _c.kind=="seal"){
        if(_dx!=0 || _dy!=0){var _len=sqrt(_dx*_dx+_dy*_dy);_c.cursor.x=clamp(_c.cursor.x+_dx/_len*300*_d,185,775);_c.cursor.y=clamp(_c.cursor.y+_dy/_len*300*_d,140,400);}
        if((_click || _held) && _p.y<410)_c.cursor={x:clamp(_p.x,185,775),y:clamp(_p.y,140,400)};
    }else if(_c.kind=="grow" && _c.phase=="light"){
        if(_dx!=0)_c.lightX=clamp(_c.lightX+_dx*220*_d,260,700);
        if(_click && abs(_p.y-170)<=65)_c.lightX=clamp(_p.x,260,700);
    }else if((_dx!=0 || _dy!=0) && _c.navTime==0){
        if(_c.kind=="cables"){if(_dx!=0)_c.side=_dx>0?1:0;if(_dy!=0)_c.row=clamp(_c.row+_dy,0,2);_c.cursor={x:_c.side==1?680:280,y:190+_c.row*100};}
        else if(_c.kind=="filter"){if(_dx!=0)_c.column=clamp(_c.column+_dx,0,2);if(_dy!=0 && !_c.latched[_c.column])_c.values[_c.column]=clamp(_c.values[_c.column]-_dy,0,4);}
        else if(_c.kind=="inverter"){if(_dx!=0)_c.column=clamp(_c.column+_dx,0,3);if(_dy!=0)_c.column=_dy>0?3:1;}
        else if(_c.kind=="meal" || _c.kind=="grow")_c.column=clamp(_c.column+(_dx!=0?_dx:_dy),0,2);_c.navTime=.16;
    }
    var _activate=pocket_flag(_input,"interact") || _click;
    if(_c.kind=="cables" && _activate){
        var _point=_click?_p:_c.cursor,_left=-1,_right=-1;
        for(var _i=0;_i<3;++_i){if(point_distance(_point.x,_point.y,280,190+_i*100)<=34)_left=_i;if(point_distance(_point.x,_point.y,680,190+_i*100)<=34)_right=_i;}
        if(_left>=0 && _c.links[_left]<0)_c.selected=_left;
        if(_right>=0 && _c.selected>=0){if(_c.order[_right]==_c.selected){_c.links[_c.selected]=_right;_c.selected=-1;rh_station_feedback(_c,"Connected!");}else rh_station_feedback(_c,"Match the shape.",true);}
        var _count=0;for(var _i=0;_i<3;++_i)if(_c.links[_i]>=0)_count++;_c.progress=_count/3;
    }else if(_c.kind=="filter" && _activate){
        if(_click){var _column=floor((_p.x-300)/180+.5);if(_column>=0 && _column<3 && abs(_p.x-(300+_column*180))<=60){_c.column=_column;if(_p.y>=175 && _p.y<=405 && !_c.latched[_column])_c.values[_column]=clamp(floor((385-_p.y)/45+.5),0,4);if(_p.y>420 && _p.y<485)rh_station_latch(_c);}}
        else rh_station_latch(_c);
    }else if(_c.kind=="seal" && (_activate || _held || _dx!=0 || _dy!=0)){
        var _before=array_length(_c.completedSteps),_sweep=_held || _dx!=0 || _dy!=0;
        while(array_length(_c.completedSteps)<array_length(_c.points)){var _next=_c.points[array_length(_c.completedSteps)];if(!(point_distance(_c.cursor.x,_c.cursor.y,_next.x,_next.y)<=_c.brushRadius || (_sweep && rh_station_segment(_next,_previous,_c.cursor)<=_c.brushRadius)))break;array_push(_c.completedSteps,array_length(_c.completedSteps));}
        if(array_length(_c.completedSteps)>_before)rh_station_feedback(_c,"Sealed!");else if(_activate)rh_station_feedback(_c,"Follow the bright seam.",_c.difficulty!="normal");_c.progress=array_length(_c.completedSteps)/array_length(_c.points);
    }else if(_c.kind=="signal"){
        if(pocket_flag(_input,"interact") || (_click && point_distance(_p.x,_p.y,770,452)<=60)){_c.channel=(_c.channel+1) mod 5;rh_station_feedback(_c,"Channel "+chr(65+_c.channel));}
        var _locked=point_distance(_c.cursor.x,_c.cursor.y,_c.target.x,_c.target.y)<=32 && _c.channel==_c.targetChannel;_c.steady=_locked?min(.8,_c.steady+_d):0;_c.progress=_c.steady/.8;
    }else if(_c.kind=="inverter" && _activate){
        var _index=_c.column;if(_click){_index=-1;for(var _i=0;_i<3;++_i)if(point_distance(_p.x,_p.y,300+_i*180,270)<=65)_index=_i;if(point_distance(_p.x,_p.y,480,452)<=100)_index=3;}
        if(_index>=0 && _index<3){if(_index==_c.faultBranch){_c.isolated=true;_c.column=3;rh_station_feedback(_c,"Fault isolated. Restore the essential bus.");}else rh_station_feedback(_c,"That branch is healthy. Use the flashing fault switch.",true);}
        else if(_index==3){if(_c.isolated){_c.busClosed=true;rh_station_feedback(_c,"Essential power restored.");}else rh_station_feedback(_c,"Isolate the flashing faulty branch first.",true);}_c.progress=_c.busClosed?1:(_c.isolated?.5:0);
    }else if(_c.kind=="meal" && _activate){
        var _index=_c.column;if(_click){_index=-1;for(var _i=0;_i<3;++_i)if(point_distance(_p.x,_p.y,300+_i*180,320)<=75)_index=_i;}
        if(_index>=0 && !_c.served[_index]){_c.served[_index]=true;rh_station_feedback(_c,"Dinner served.");_c.column=0;for(var _i=0;_i<3;++_i)if(!_c.served[_i]){_c.column=_i;break;}}_c.progress=rh_native_count(_c.served)/3;
    }else if(_c.kind=="grow"){
        if(_c.phase=="water" && _activate){var _index=_c.column;if(_click){_index=-1;for(var _i=0;_i<3;++_i)if(point_distance(_p.x,_p.y,320+_i*160,330)<=70)_index=_i;}
            if(_index>=0 && !_c.watered[_index]){_c.watered[_index]=true;_c.pour={index:_index,time:.35};rh_station_feedback(_c,"Watered.");_c.column=0;for(var _i=0;_i<3;++_i)if(!_c.watered[_i]){_c.column=_i;break;}}
            if(rh_native_count(_c.watered)==3){_c.phase="light";rh_station_feedback(_c,"Slide the lamp over our seedlings.");}}
        if(_c.phase=="light"){_c.alignedTime=abs(_c.lightX-480)<=_c.lightTolerance?_c.alignedTime+_d:0;if(_c.alignedTime>=.4){_c.phase="grow";rh_station_feedback(_c,"Water and light. Watch our seedlings grow.");}}
        else if(_c.phase=="grow")_c.plantGrowth=min(1,_c.plantGrowth+_d/2);_c.progress=(rh_native_count(_c.watered)+real(_c.phase=="grow")+_c.plantGrowth)/5;
    }
    if(_c.kind=="filter"){if(_c.difficulty=="normal")for(var _i=0;_i<3;++_i)if(_c.values[_i]==_c.targets[_i])_c.latched[_i]=true;_c.progress=rh_native_count(_c.latched)/3;}
    if(_c.progress>=1-.00000001){_c.progress=1;_c.completed=true;rh_station_feedback(_c,"Ready!");}
}
function rh_station_begin(_s,_task,_kind,_options={}){
    if(is_struct(_s.stationChallenge))return false;
    var _text=_task+(variable_struct_exists(_options,"choice")?_options.choice:""),_seed=_s.mission.seed;
    for(var _i=1;_i<=string_length(_text);++_i)_seed+=ord(string_char_at(_text,_i));_options.seed=_seed;_options.difficulty=_s.mission.settings.difficulty;
    var _c=rh_station_create(_kind,_options);_c.task=_task;_c.choice=variable_struct_exists(_options,"choice")?_options.choice:"";_c.hostPhase=_s.phase;_c.applied=false;
    _s.stationChallenge=_c;_s.prompt=undefined;_s.repairJob="";return true;
}
function rh_station_finish(_s,_board){
    if(!_board.completed || _board.applied || _board.hostPhase!=_s.phase)return false;_board.applied=true;
    if(variable_struct_exists(_s.mission.stageStats,_s.phase))variable_struct_get(_s.mission.stageStats,_s.phase).mistakes+=_board.mistakes;
    var _task=_board.task,_choice=_board.choice,_r=_s.mission.resources;
    if(_task=="battery" && !_s.tasks.batteryDelivered && _s.player.carrying=="battery"){
        _s.player.carrying="";_s.batteryX=760;_s.batteryY=350;_s.tasks.batteryDelivered=true;rh_message(_s,"Jack: We have light. Come inside.");rh_save(_s,"battery");return true;
    }
    if(_task=="airfilter" && _s.tasks.spareInstalled && !_s.tasks.airFixed){_s.tasks.airFixed=true;_s.repair=1.8;_s.repairJob="";rh_message(_s,"Jack: That hum means home.");rh_save(_s,"air unit fixed");return true;}
    var _c=variable_struct_exists(_s,"chapter")?_s.chapter:{};
    if(_task=="greenhouse-repair" && _s.phase=="greenhouse"){
        var _index=real(string_delete(_choice,1,7));
        if(_index>=0 && _index<array_length(_c.found) && _c.diagnosed && _c.found[_index] && !_c.repaired[_index] && rh_pay(_s,_c.config.damage[_index].cost)){
            _c.repaired[_index]=true;
            for(var _gap=0;_gap<array_length(_c.found);++_gap){
                if(_c.found[_gap] && !_c.repaired[_gap] && rh_afford(_s,_c.config.damage[_gap].cost) && rh_pay(_s,_c.config.damage[_gap].cost))_c.repaired[_gap]=true;
            }
        }
        rh_greenhouse_menu(_s);
    }else if(_s.phase=="circuit" && !_c.fixed && (_task=="circuit-replace" || _task=="circuit-bypass")){
        if(_task=="circuit-replace" && rh_pay(_s,{spareParts:1,power:3})){_c.fixed=true;rh_flag_set(_s,"inverterFixed");}
        else if(_task=="circuit-bypass"){_c.fixed=true;rh_flag_set(_s,"inverterBypassed");_r.power=max(0,_r.power-8);}
    }else if(_s.phase=="garden"){
        if(_task=="garden-plant" && !_c.planted && rh_pay(_s,{water:6,power:4})){_c.planted=true;_r.food=clamp(_r.food+(rh_flag(_s,"greenhouseDamaged")?9:20),0,100);rh_flag_set(_s,"cropExpanded");}
        else if(_task=="garden-ration" && !_c.planted){_c.planted=true;rh_flag_set(_s,"foodRationed");}
        else if(_task=="garden-meal" && !_c.fed){
            if(_choice=="fresh" && rh_pay(_s,{food:10,water:2})){_c.fed=true;_r.crewHealth=clamp(_r.crewHealth+6,0,100);rh_flag_set(_s,"freshMeal");}
            else if(_choice=="packed" && rh_pay(_s,{food:5})){_c.fed=true;rh_flag_set(_s,"packedMeal");}
            else if(_choice=="share"){_c.fed=true;_r.crewHealth=max(60,_r.crewHealth-3);rh_flag_set(_s,"sharedEmergencyMeal");}
        }else if(_task=="garden-health" && _c.fed && !_c.health){_c.health=true;rh_flag_set(_s,"healthRecorded");}
    }else if(_task=="comms-align" && _s.phase=="comms" && _c.camera && !_c.tuned)_c.tuned=true;
    else if(_task=="explore-seal" && _s.phase=="explore" && _c.phase=="sampling")explore_interact(_c,{x:730,y:365});
    else if(_task=="return-harness" && _s.phase=="return" && _c.phase=="preflight"){_c.harnessChecked=true;return_interact(_c,{x:720,y:185});}
    rh_message(_s,"Ready. Nice work, crew.");return true;
}
function rh_station_advance(_s,_dt,_input){
    if(!is_struct(_s.stationChallenge))return false;
    if(_s.paused || !is_undefined(_s.story))return true;
    var _board=_s.stationChallenge;if(_board.completed){_s.stationChallenge=undefined;rh_station_finish(_s,_board);}else rh_station_update(_board,_dt,_input);return true;
}
function rh_station_connector(_x,_y,_index,_selected=false){
    var _colors= [ $f0bd71,$8ed5d9,$c8a4e2];draw_set_color(rh_color(_colors[_index]));
    if(_index==0)draw_circle(_x,_y,20,false);else if(_index==1)draw_rectangle(_x-18,_y-18,_x+18,_y+18,false);else draw_triangle(_x,_y-23,_x+24,_y+18,_x-24,_y+18,false);
    draw_set_color(rh_color(_selected?$fff3d6:$20313e));draw_circle(_x,_y,27,true);draw_set_halign(fa_center);rh_text(_x,_y-10,string(_index+1),$20313e,.55);draw_set_halign(fa_left);
}
function rh_station_draw(_s,_font){
    var _c=_s.stationChallenge;if(_c.kind=="relay"){rh_relay_draw(_c,_font);return;}draw_set_font(_font);draw_set_halign(fa_left);draw_set_valign(fa_top);draw_set_alpha(1);draw_clear(rh_color($101e2c));rh_box(140,105,680,315,$263b49);
    draw_set_halign(fa_center);rh_text(480,36,_c.title,$f4e9d0,1.05);var _hint="Aim and match channel C";
    if(_c.completed)_hint="READY!";else if(_c.kind=="cables")_hint="Match the battery lead shapes";else if(_c.kind=="filter")_hint=_c.difficulty=="normal"?"Line up the green marks":"Align and latch";else if(_c.kind=="seal")_hint="Paint along the seam";else if(_c.kind=="inverter")_hint=_c.isolated?"Restore the essential bus":"Switch OFF the faulty branch";else if(_c.kind=="meal")_hint="Serve a food pack to each crew tray";else if(_c.kind=="grow")_hint=_c.phase=="water"?"Water each seedling":(_c.phase=="light"?"Move the lamp over our seedlings":"Water and light - our seedlings are growing");
    rh_text(480,99,_hint,$a9dacf,.75);draw_set_halign(fa_left);var _colors= [ $f0bd71,$8ed5d9,$c8a4e2];
    if(_c.kind=="cables"){
        for(var _i=0;_i<3;++_i)if(_c.links[_i]>=0){draw_set_color(rh_color(_colors[_i]));draw_line_width(280,190+_i*100,680,190+_c.links[_i]*100,8);}
        if(_c.selected>=0){draw_set_color(rh_color(_colors[_c.selected]));draw_line_width(280,190+_c.selected*100,430,190+_c.selected*100,6);}
        for(var _i=0;_i<3;++_i){rh_station_connector(280,190+_i*100,_i,_c.selected==_i);rh_station_connector(680,190+_i*100,_c.order[_i]);
            if(_c.variant=="meal"){var _labels=["WATER","VEG","MEAL"];rh_text(175,180+_i*100,_labels[_i],$d6e2cc,.48);rh_text(720,180+_i*100,_labels[_c.order[_i]],$d6e2cc,.48);}}
        draw_set_color(rh_color($f7ecd1));draw_rectangle(_c.cursor.x-32,_c.cursor.y-32,_c.cursor.x+32,_c.cursor.y+32,true);
    }else if(_c.kind=="filter"){
        for(var _i=0;_i<3;++_i){var _x=300+_i*180;rh_box(_x-38,178,76,225,$162732);rh_box(_x-35,373-_c.targets[_i]*45,70,24,$91cab8);draw_set_color(rh_color(_c.latched[_i]?$adedd1:$f3d6a6));draw_line_width(_x-24,385-_c.values[_i]*45,_x+24,385-_c.values[_i]*45,12);
            rh_box(_x-55,423,110,55,_c.latched[_i]?$3e8272:(_c.column==_i?$718ba1:$3b5263));draw_set_halign(fa_center);rh_text(_x,438,_c.latched[_i]?"OK":(_c.difficulty=="normal"?"LINE UP":"LATCH"),$f4e9d0,.68);
            if(_c.variant=="grow"){var _labels=["WATER","LIGHT","FEED"];rh_text(_x,140,_labels[_i],$d6e2cc,.5);}draw_set_halign(fa_left);
        }
    }else if(_c.kind=="inverter"){
        for(var _i=0;_i<3;++_i){var _x=300+_i*180,_fault=_i==_c.faultBranch;draw_set_color(rh_color(_fault && !_c.isolated?$ec9c7a:$90c8b3));draw_line_width(_x,165,_x,355,8);rh_box(_x-64,210,128,130,$3b5668);draw_set_halign(fa_center);rh_text(_x,225,_fault?"INVERTER":"HEALTHY",$e5d7b2,.55);rh_text(_x,286,_fault?(_c.isolated?"OFF":"FAULT"):"ON",_fault?$efba84:$b6dcc9,.8);draw_set_halign(fa_left);}
        rh_box(355,423,250,55,_c.isolated?$4f8876:$445d6c);draw_set_halign(fa_center);rh_text(480,438,"RESTORE BUS",$f4e9d0,.75);draw_set_halign(fa_left);
    }else if(_c.kind=="meal"){
        var _names=["Emma","Chloe","Noah"];for(var _i=0;_i<3;++_i){var _x=300+_i*180;rh_top_person(_x,243,1,false,$a5c1b5,false,0);draw_set_halign(fa_center);rh_text(_x,255,_names[_i],$e5dcc4,.65);draw_set_color(rh_color($e2ddbd));draw_ellipse(_x-64,292,_x+64,350,false);if(_c.served[_i]){rh_box(_x-35,305,70,28,$96ae7b);rh_text(_x,370,"SERVED",$b7debf,.65);}else rh_text(_x,370,"SERVE",$e7d6b4,.65);draw_set_halign(fa_left);}
    }else if(_c.kind=="grow"){
        draw_set_color(rh_color($a2b8aa));draw_line_width(260,170,700,170,8);rh_box(_c.lightX-58,150,116,35,$c9c6a1);draw_set_alpha(.18);draw_set_color(rh_color($f8e39a));draw_triangle(_c.lightX,185,240,346,720,346,false);draw_set_alpha(1);
        for(var _i=0;_i<3;++_i){var _x=320+_i*160,_height=8+(_c.watered[_i]?18:0)+_c.plantGrowth*62;rh_box(_x-48,325,96,52,$977260);rh_box(_x-53,320,106,17,$b48a6c);draw_set_color(rh_color(_c.watered[_i]?$8ec47d:$b4a16b));draw_line_width(_x,324,_x,324-_height,5);draw_ellipse(_x-26,313-_height,_x,325-_height,false);draw_ellipse(_x,301-_height,_x+26,313-_height,false);draw_set_halign(fa_center);rh_text(_x,402,_c.watered[_i]?"Watered":"WATER",$d2e2c7,.65);draw_set_halign(fa_left);}
        if(_c.pour.time>0){var _x=320+_c.pour.index*160;rh_box(_x+35,236,32,26,$82bdc0);draw_set_color(rh_color($b4e5e0));draw_line_width(_x+37,251,_x+13,265,4);draw_line_width(_x+13,265,_x,306,4);}
        rh_text(295,455,"Growth time is shortened for our game.",$c6dac6,.6);
    }else if(_c.kind=="seal"){
        for(var _i=1;_i<array_length(_c.points);++_i){var _a=_c.points[_i-1],_b=_c.points[_i];draw_set_color(rh_color($df8e74));draw_line_width(_a.x,_a.y,_b.x,_b.y,4);}
        for(var _i=0;_i<array_length(_c.points);++_i){var _p=_c.points[_i],_done=_i<array_length(_c.completedSteps);draw_set_color(rh_color(_done?$96ddbd:(_i==array_length(_c.completedSteps)?$f3cf85:$6b5360)));draw_circle(_p.x,_p.y,_i==array_length(_c.completedSteps)?25:15,false);}
    }else{
        draw_set_color(rh_color($739297));for(var _r=40;_r<=120;_r+=40)draw_circle(_c.target.x,_c.target.y,_r,true);draw_set_color(rh_color($78bea9));draw_circle(_c.target.x,_c.target.y,32,true);draw_set_color(rh_color($c6aa73));draw_line_width(230,375,_c.cursor.x,_c.cursor.y,4);rh_box(195,365,70,30,$c6c8b8);rh_box(710,423,120,55,$4c6879);draw_set_halign(fa_center);rh_text(770,438,"CH "+chr(65+_c.channel),$f4e9d0,.75);draw_set_halign(fa_left);
    }
    if(_c.kind=="seal" || _c.kind=="signal"){var _p=_c.cursor;draw_set_color(c_white);draw_circle(_p.x,_p.y,11,true);draw_line(_p.x-20,_p.y,_p.x+20,_p.y);draw_line(_p.x,_p.y-20,_p.x,_p.y+20);}
    var _controls="Mouse or arrows + E / Enter";
    if(_c.kind=="seal")_controls="Drag along the seam or move with arrows";
    else if(_c.kind=="inverter")_controls="Click a switch or arrows + Enter";
    else if(_c.kind=="meal")_controls="Click a crew tray or Enter to serve";
    else if(_c.kind=="grow")_controls=_c.phase=="water"?"Click seedlings or arrows + Enter":(_c.phase=="light"?"Click the lamp rail or A / D":"Water + light. Watch our seedlings grow.");
    rh_box(340,490,280,8,$344e5c);rh_box(340,490,max(1,280*_c.progress),8,$9edabe);draw_set_halign(fa_center);rh_text(480,510,_c.feedbackTime>0?_c.feedback:_controls,$d0e0df,.6);draw_set_halign(fa_left);rh_text(825,12,"ESC Pause",$b7ccbd,.5);
}

function rh_relay_draw(_c,_font){
    draw_set_font(_font);draw_set_halign(fa_left);draw_set_valign(fa_top);draw_clear(rh_color($122a3b));rh_box(45,100,870,360,$39485f);
    for(var _i=0;_i<38;++_i)rh_box(65+(_i*131) mod 825,115+(_i*73) mod 240,2,2,$e4dfd3);
    draw_set_color(rh_color($8d6261));draw_triangle(45,460,200,355,430,460,false);draw_triangle(320,460,590,365,915,460,false);
    var _t=_c.target;rh_box(_t.x-14,_t.y-10,28,20,$d5d5bf);rh_box(_t.x-57,_t.y-17,35,34,$6688a2);rh_box(_t.x+22,_t.y-17,35,34,$6688a2);draw_set_color(rh_color($9acfc9));draw_circle(_t.x,_t.y,71,true);
    var _p=_c.cursor;draw_set_color(rh_color(_c.progress>0?$b8e1bb:$efc18c));draw_circle(_p.x,_p.y,24,true);draw_line(_p.x-44,_p.y,_p.x+44,_p.y);draw_line(_p.x,_p.y-44,_p.x,_p.y+44);
    draw_set_color(rh_color($c6c6b2));draw_line_width(160,455,160+(_p.x-480)*.08,414-(400-_p.y)*.06,8);
    draw_set_halign(fa_center);rh_text(480,35,"DISH CAMERA",$efe8d0,1.15);rh_text(480,490,_c.completed?"Earth link ready.":"Aim toward the relay - arrows or click",$c8ded0,.75);rh_box(330,523,300,6,$294657);rh_box(330,523,300*_c.progress,6,$a2d6c3);draw_set_halign(fa_left);
}
