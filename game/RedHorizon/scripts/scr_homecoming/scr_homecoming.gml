/// Fictional screen-space return and training lab. No trajectory, chemistry or dose calculation.
function rh_home_gates(){return [{x:380,y:180,rx:150,ry:46},{x:610,y:300,rx:150,ry:46}];}
function rh_home_instruments(){return [{x:240,y:255},{x:480,y:255},{x:720,y:255}];}
function rh_home_near(_a,_b,_r=65){return point_distance(_a.x,_a.y,_b.x,_b.y)<=_r;}
function rh_home_findings(_mission){
    var _d=rh_config("homecoming-science.json"),_f=_mission.flags,_status="protected";
    if(!pocket_flag(_f,"sampleCollected"))_status="no-sample";
    else if(!pocket_flag(_f,"sampleSealed") && !pocket_flag(_f,"returnSampleContained"))_status="unsealed";
    else if(!pocket_flag(_f,"contaminationCleaned"))_status="contamination-uncertain";
    else if(!pocket_flag(_f,"sampleSealed"))_status="late-contained";
    var _route=pocket_flag(_f,"exploreLongRoute")?"long":"short",_where=variable_struct_get(_d.routeContexts,pocket_flag(_f,"sampleCollected")?"collected":"missing"),_out=[];
    for(var _i=0;_i<array_length(_d.findings);++_i){var _c=_d.findings[_i],_context=_c.id=="lab-integrity"?variable_struct_get(_d.integrityContexts,_status):_c.context;
        if(_c.id=="lab-grains")_context+=" "+variable_struct_get(_where,_route);
        array_push(_out,{id:_c.id,title:_c.title,result:variable_struct_get(_c.results,_status),context:"TRAINING LAB: a fictional comparison. "+_context,visual:_c.visual,integrity:_status,sourceRefs:_c.sourceRefs});}
    return _out;
}
function rh_home_transition(_h,_phase,_message){
    _h.phase=_phase;_h.phaseTime=0;_h.message=_message;_h.prompt=undefined;
    if(_phase=="recovery"){_h.capsule={x:300,y:325};_h.actor={x:300,y:325};for(var _i=0;_i<4;++_i){_h.crew[_i].x=300;_h.crew[_i].y=325+_i*3;}}
    if(_phase=="celebration"){_h.actor={x:170,y:410};for(var _i=0;_i<4;++_i){_h.crew[_i].x=330+_i*100;_h.crew[_i].y=340;}}
    if(_phase=="lab")_h.actor={x:130,y:430};
}
function rh_home_refresh(_h){
    _h.prompt=undefined;
    switch(_h.phase){
        case "reentry":_h.objective=_h.gateIndex<2?"Steer through the bright return corridor.":"Parachute approach. The rescue team is ready.";break;
        case "splashdown":_h.objective="Capsule recovery. A fictional landing, shown slowly.";break;
        case "recovery":
            _h.objective=!_h.capsuleHatchOpen?"Open the capsule hatch and step onto the rescue deck.":(!_h.rescueReady?"Help the rescue team at the marked hatch.":"Meet everyone at the rescue hatch.");
            if(!_h.capsuleHatchOpen && rh_home_near(_h.actor,{x:300,y:325}))_h.prompt={x:300,y:325,label:"E / Enter: Step out of the capsule"};
            else if(_h.capsuleHatchOpen && rh_home_near(_h.actor,{x:820,y:405}))_h.prompt={x:820,y:405,label:_h.rescueReady?"Crew coming aboard":"E / Enter: Help the rescue team"};break;
        case "celebration":_h.objective="Your crew is here. Walk onto the welcome dock.";break;
        case "lab-intro":_h.objective="Several days later - Sample curation laboratory";break;
        case "lab":
            if(is_struct(_h.activeInstrument)){var _a=_h.activeInstrument;_a.progress=clamp(1-abs(_a.focus-_a.target)/.25,0,1);_h.objective="Move the focus into the wide green target, then capture the reading.";_h.prompt={x:480,y:475,label:abs(_a.focus-_a.target)<=.1?"E / Enter: Capture aligned reading":"A / D adjusts focus"};}
            else{_h.objective=array_length(_h.labDone)==3?"All three analyses recorded. Walk to the lab exit.":"Visit the three instruments and check each reading.";var _stations=rh_home_instruments();for(var _i=0;_i<3;++_i)if(rh_home_near(_h.actor,_stations[_i],105)){_h.prompt={x:_stations[_i].x,y:_stations[_i].y,label:array_contains(_h.labDone,_i)?"Analysis recorded":"E / Enter: Use this instrument"};break;}}break;
        case "credits":_h.objective="The people who made this mission.";break;
        case "complete":_h.objective="Welcome home.";break;
    }
}
function rh_home_create(_mission){
    var _crew=[],_ids=["leo","mira","nia","ari"],_names=["Jack","Emma","Chloe","Noah"];
    for(var _i=0;_i<4;++_i)array_push(_crew,{id:_ids[_i],name:_names[_i],x:270,y:65,recovered:false,exited:false});
    var _h={phase:"reentry",time:0,phaseTime:0,paused:false,completed:false,capsule:{x:270,y:65},actor:{x:270,y:65},crew:_crew,gateIndex:0,parachute:false,capsuleHatchOpen:false,rescueReady:false,recoveryTime:0,labFindings:rh_home_findings(_mission),labDone:[],activeInstrument:undefined,labResult:undefined,prompt:undefined,message:"Emma: Earth ahead. Follow the wide corridor. The rescue team is waiting.",objective:"",pressed:false,pointerPressed:false,creditsTime:0,creditsPaused:false};rh_home_refresh(_h);return _h;
}
function rh_home_walk(_h,_d,_input){var _dx=real(pocket_flag(_input,"right"))-real(pocket_flag(_input,"left")),_dy=real(pocket_flag(_input,"down"))-real(pocket_flag(_input,"up")),_len=max(1,sqrt(_dx*_dx+_dy*_dy));_h.actor.x=clamp(_h.actor.x+_dx/_len*185*_d,70,900);_h.actor.y=clamp(_h.actor.y+_dy/_len*185*_d,_h.phase=="lab"?300:370,470);}
function rh_home_toward(_actor,_target,_d){var _len=point_distance(_actor.x,_actor.y,_target.x,_target.y),_amount=min(_len,90*_d);if(_len>0){_actor.x+=(_target.x-_actor.x)/_len*_amount;_actor.y+=(_target.y-_actor.y)/_len*_amount;}}
function rh_home_update(_h,_dt,_input={}){
    if(_h.paused || _h.completed || !pocket_finite(_dt) || _dt<=0 || _h.phase=="credits" || _h.phase=="complete")return;
    var _d=min(_dt,.05),_held=pocket_flag(_input,"interact") || pocket_flag(_input,"enter") || pocket_flag(_input,"confirm") || pocket_flag(_input,"use"),_pressed=_held && !_h.pressed;_h.pressed=_held;
    var _p=variable_struct_exists(_input,"pointer")?_input.pointer:undefined,_point=is_struct(_p) && pocket_finite(_p.x) && pocket_finite(_p.y),_pointerHeld=_point && (pocket_flag(_p,"pressed") || pocket_flag(_p,"down")),_click=_pointerHeld && !_h.pointerPressed;_h.pointerPressed=_pointerHeld;
    _h.time+=_d;_h.phaseTime+=_d;
    if(_h.phase=="reentry"){
        var _dx=real(pocket_flag(_input,"right"))-real(pocket_flag(_input,"left")),_dy=real(pocket_flag(_input,"down"))-real(pocket_flag(_input,"up"));_h.capsule.x=clamp(_h.capsule.x+_dx*170*_d,70,890);_h.capsule.y+=clamp(62+_dy*45,17,107)*_d;
        if(_h.gateIndex<2){var _gate=rh_home_gates()[_h.gateIndex];if(_h.capsule.y>=_gate.y){if(abs(_h.capsule.x-_gate.x)<=_gate.rx){_h.gateIndex++;_h.message=_h.gateIndex==2?"Emma: Corridor complete. Parachute ready.":"Jack: First corridor clear. Follow the next bright ring.";}else{_h.capsule.y=_gate.y;_h.message="Steer toward the bright corridor. The approach waits safely for you.";}}}
        _h.actor={x:_h.capsule.x,y:_h.capsule.y};if(_h.gateIndex==2 && _h.capsule.y>=390){_h.parachute=true;rh_home_transition(_h,"splashdown","Parachute open. A fictional splashdown and rescue, shown gently for our story.");}
    }else if(_h.phase=="splashdown"){
        _h.capsule.x+=(300-_h.capsule.x)*min(1,_d*1.4);_h.capsule.y=390+min(1,_h.phaseTime/3.2)*65;_h.actor={x:_h.capsule.x,y:_h.capsule.y};if(_h.phaseTime>=3.2)rh_home_transition(_h,"recovery","Rescue team: Capsule secure. Open the hatch when you are ready.");
    }else if(_h.phase=="recovery"){
        if(!_h.capsuleHatchOpen){if(_pressed || (_click && rh_home_near(_p,{x:300,y:325},85))){_h.capsuleHatchOpen=true;_h.actor={x:375,y:405};_h.message="Jack: One at a time. Emma, Chloe and Noah are right behind us.";}rh_home_refresh(_h);return;}
        rh_home_walk(_h,_d,_input);
        if(rh_home_near(_h.actor,{x:820,y:405}) && (_pressed || (_click && rh_home_near(_p,{x:820,y:405},85)))){_h.rescueReady=true;_h.message="Rescue team: Hatch ready. Stay here while everyone comes aboard.";}
        _h.recoveryTime+=_d;var _all=true;
        for(var _i=0;_i<4;++_i){var _person=_h.crew[_i];if(!_person.recovered && _h.recoveryTime>=_i*.45){var _target=_person.exited?{x:745+_i*22,y:405}:{x:375,y:405};rh_home_toward(_person,_target,_d);if(rh_home_near(_person,_target,2)){if(!_person.exited)_person.exited=true;else if(_h.rescueReady)_person.recovered=true;}}if(!_person.recovered)_all=false;}
        if(_h.rescueReady && _all && rh_home_near(_h.actor,{x:820,y:405}))rh_home_transition(_h,"celebration","Welcome home! Walk with your crew to the public celebration.");
    }else if(_h.phase=="celebration"){rh_home_walk(_h,_d,_input);if(rh_home_near(_h.actor,{x:800,y:405},60))rh_home_transition(_h,"lab-intro","Several days later - Sample curation laboratory");
    }else if(_h.phase=="lab-intro"){if(_h.phaseTime>=1.8)rh_home_transition(_h,"lab","Noah: Three instruments, three careful checks. Compare each reading before recording a result.");
    }else if(_h.phase=="lab"){
        if(is_struct(_h.activeInstrument)){
            var _a=_h.activeInstrument;
            if(pocket_flag(_input,"cancel") || (_click && rh_home_near(_p,{x:130,y:425},55))){_h.activeInstrument=undefined;_h.message="The instrument keeps your completed results. You can return to this reading.";rh_home_refresh(_h);return;}
            var _dir=real(pocket_flag(_input,"right") || pocket_flag(_input,"up"))-real(pocket_flag(_input,"left") || pocket_flag(_input,"down"));_a.focus=clamp(_a.focus+_dir*.55*_d,0,1);
            if(_point && (pocket_flag(_p,"down") || _click) && _p.y>=330 && _p.y<=390)_a.focus=clamp((_p.x-285)/390,0,1);
            if(_pressed || (_click && rh_home_near(_p,{x:780,y:425},55))){if(abs(_a.focus-_a.target)<=.1){array_push(_h.labDone,_a.index);_h.labResult=_h.labFindings[_a.index];_h.message=_h.labResult.result;_h.activeInstrument=undefined;}else _h.message="Bring the focus into the wide green target. Then capture a reading. No supplies are lost.";}
        }else{
            rh_home_walk(_h,_d,_input);var _stations=rh_home_instruments(),_initial=[.16,.84,.12],_targets=[.68,.31,.57];
            for(var _i=0;_i<3;++_i)if(rh_home_near(_h.actor,_stations[_i],105)){
                if(_pressed || (_click && rh_home_near(_p,_stations[_i],100))){if(array_contains(_h.labDone,_i))_h.labResult=_h.labFindings[_i];else{_h.activeInstrument={index:_i,focus:_initial[_i],target:_targets[_i],progress:0};_h.labResult=undefined;_h.message="A / D or the focus rail adjusts the instrument. E / Enter captures an aligned reading.";}}break;}
            if(array_length(_h.labDone)==3 && rh_home_near(_h.actor,{x:870,y:430},60))rh_home_transition(_h,"credits","Your samples and careful records are ready. Meet the people behind the mission.");
        }
    }rh_home_refresh(_h);
}
function rh_home_finish(_h){if(_h.phase!="credits")return false;rh_home_transition(_h,"complete","Welcome home. Your next mission starts with a new question.");_h.completed=true;rh_home_refresh(_h);return true;}
function rh_home_enter(_s){rh_flag_set(_s,"earthOrbitReached");rh_flag_set(_s,"returnedToEarth",false);_s.phase="homecoming";_s.homecoming=rh_home_create(_s.mission);_s.story=undefined;_s.prompt=undefined;_s.routeChallenge=undefined;rh_save(_s,"Earth approach");}
function rh_home_tick(_s,_dt,_input){
    if(_s.paused || !pocket_finite(_dt) || _dt<=0)return;var _h=_s.homecoming;
    var _allRecovered=true;for(var _i=0;_i<4;++_i)if(!_h.crew[_i].recovered)_allRecovered=false;if(_allRecovered)rh_flag_set(_s,"returnedToEarth");
    if(_h.phase=="credits"){
        if(pocket_flag(_input,"creditsPause"))_h.creditsPaused=!_h.creditsPaused;
        if(!_h.creditsPaused)_h.creditsTime+=min(_dt,.05)*(pocket_flag(_input,"fastForward")?4:1);
        if(pocket_flag(_input,"interact") || pocket_flag(_input,"skip") || _h.creditsTime*32>540+array_length(rh_home_credits())*42){rh_home_finish(_h);_s.phase="complete";_s.endingTime=0;}return;
    }
    rh_home_update(_h,_dt,_input);
    if(array_contains(["celebration","lab-intro","lab","credits","complete"],_h.phase))rh_flag_set(_s,"returnedToEarth");
}
function rh_title_select(_s,_id){if(_s.phase!="title")return false;var _rules=rh_difficulty_rules(_id);_s.mission=rh_mission_create({difficulty:_rules.id,seed:_s.mission.seed});return true;}
function rh_home_credit_wrap(_out,_text){
    var _remaining=_text;while(string_length(_remaining)>66){var _cut=66;while(_cut>1 && string_char_at(_remaining,_cut)!=" ")_cut--;if(_cut<=1)_cut=66;array_push(_out,string_copy(_remaining,1,_cut));_remaining=string_delete(_remaining,1,_cut);}
    if(string_length(_remaining)>0)array_push(_out,_remaining);return _out;
}
function rh_home_credits(){
    static _lines=undefined;if(!is_undefined(_lines))return _lines;var _data=rh_config("creator-credits.json");_lines=["RED HORIZON","Junior Astronaut Mission Trainer","FIVE MINDS. ONE MISSION."];
    for(var _i=0;_i<array_length(_data.creators);++_i){array_push(_lines,_data.creators[_i].name);_lines=rh_home_credit_wrap(_lines,_data.creators[_i].role);}
    for(var _i=0;_i<array_length(_data.attributions);++_i){array_push(_lines,_data.attributions[_i].title);_lines=rh_home_credit_wrap(_lines,_data.attributions[_i].text);}
    array_push(_lines,"Full public source records: CITATIONS.md","DejaVu Sans fallback - included license","Screen distances and timings are fictional game balance","Training results are fictional, not returned Mars measurements","Thank you for bringing everyone home.");return _lines;
}
function rh_home_text(_x,_y,_text,_width=850,_scale=.7){draw_set_color(rh_color($e4eee5));draw_text_ext_transformed(_x,_y,_text,29,_width,_scale,_scale,0);}
function rh_home_capsule(_x,_y,_open=false){rh_box(_x-31,_y-10,62,42,$e4d9c3);draw_set_color(rh_color($e4d9c3));draw_triangle(_x-31,_y-10,_x,_y-47,_x+31,_y-10,false);rh_box(_x-14,_y-4,28,28,_open?$162b36:$6fb9cb);rh_box(_x-37,_y+30,74,8,$b78368);}
function rh_home_draw(_s,_font){
    var _h=_s.homecoming;draw_set_font(_font);draw_set_alpha(1);draw_set_halign(fa_left);draw_set_valign(fa_top);draw_clear(rh_color($132b3d));
    if(_s.phase=="complete"){
        draw_set_halign(fa_center);rh_text(480,130,"WELCOME HOME",$f6ddb1,1.9);rh_text(480,220,"Your crew and careful records made it.",$c8e5d1,.85);rh_text(480,280,rh_difficulty_rules(_s.mission.settings.difficulty).label+" mission: "+string(rh_mission_stars(_s))+" / 3 stars",$e9c980,.85);
        rh_box(240,365,230,62,$3e756a);rh_box(490,365,230,62,$415b72);rh_text(355,385,"E / Enter: Replay",$fff4d9,.77);rh_text(605,385,"T: Title",$fff4d9,.77);rh_text(480,460,"Replay opens the difficulty picker for a fresh mission.",$b6d6ce,.6);draw_set_halign(fa_left);return;
    }
    if(_h.phase=="credits"){
        var _lines=rh_home_credits();draw_set_halign(fa_center);
        for(var _i=0;_i<array_length(_lines);++_i){var _y=540-_h.creditsTime*32+_i*42;if(_y>77 && _y<455)rh_text(480,_y,_lines[_i],_i<3?$f2d3a0:$c8dfd3,_i==0?1.7:(_i==1?1:.73));}
        rh_box(0,0,960,72,$112434);rh_text(480,20,"THE PEOPLE BEHIND OUR MISSION",$efd1a5,.85);rh_box(0,463,960,77,$112434);
        rh_text(480,478,(_h.creditsPaused || _s.paused)?"PAUSED - Space / Escape resumes":"Space pauses - Hold Down / F to fast-forward",$c4dfd1,.62);rh_text(480,510,"E / Enter / X: Skip to replay and title",$e9d7b5,.65);draw_set_halign(fa_left);return;
    }
    if(_h.phase=="reentry" || _h.phase=="splashdown"){
        rh_box(0,355,960,185,$387a94);rh_box(0,420,960,120,$3e92a6);for(var _x=0;_x<960;_x+=90){draw_set_color(rh_color($8ed4d3));draw_line(_x,480+sin(_x+_h.time)*5,_x+50,480+sin(_x+_h.time)*5);}
        if(_h.phase=="reentry"){var _gates=rh_home_gates();for(var _i=0;_i<2;++_i){var _g=_gates[_i];draw_set_color(rh_color(_i<_h.gateIndex?$83c4a4:$f3d18a));draw_ellipse(_g.x-_g.rx,_g.y-_g.ry,_g.x+_g.rx,_g.y+_g.ry,true);}}
        rh_home_capsule(_h.capsule.x,_h.capsule.y);if(_h.parachute){var _x=_h.capsule.x,_y=_h.capsule.y;draw_set_color(rh_color($efc9a1));draw_ellipse(_x-80,_y-190,_x+80,_y-115,false);draw_set_color(c_white);draw_line(_x-80,_y-140,_x-25,_y-20);draw_line(_x+80,_y-140,_x+25,_y-20);}
    }else if(_h.phase=="recovery"){
        rh_box(0,250,960,290,$317b98);rh_box(80,370,800,116,$506a76);rh_box(710,190,205,180,$b9c7bf);rh_box(775,310,100,80,$2e5965);rh_home_capsule(300,325,_h.capsuleHatchOpen);rh_text(755,280,"RESCUE",$173644,.8);rh_text(730,462,"HELP HERE",$e7d1a5,.63);
    }else if(_h.phase=="celebration"){
        rh_box(0,150,960,390,$d2cdb9);rh_box(230,250,540,115,$5e8e92);draw_set_halign(fa_center);rh_text(500,150,"WELCOME HOME, CREW!",$173e53,1.5);draw_set_halign(fa_left);
        for(var _i=0;_i<16;++_i){var _x=65+_i*55;draw_set_color(rh_color(_i mod 2==0?$997d69:$799b94));draw_circle(_x,300+(_i mod 3)*16,10,false);rh_box(_x-10,310+(_i mod 3)*16,20,31,$56747c);}
        rh_box(748,385,103,50,$8db3a1);rh_text(760,450,"WALK HERE",$1e4d59,.6);
    }else if(_h.phase=="lab-intro"){
        draw_set_halign(fa_center);rh_text(480,200,"SEVERAL DAYS LATER",$efd1a5,1.7);rh_text(480,280,"Sample curation laboratory",$b6d9d0,1);rh_text(480,350,"Fictional story pacing and training results",$a1c0ba,.65);draw_set_halign(fa_left);
    }else if(_h.phase=="lab"){
        rh_box(70,115,830,360,$c7d5cc);rh_box(70,315,830,160,$748e92);var _stations=rh_home_instruments();
        for(var _i=0;_i<3;++_i){var _x=_stations[_i].x;rh_box(_x-80,240,160,70,$3e626d);rh_box(_x-65,173,130,65,$234a5b);rh_box(_x-52,184,104,40,array_contains(_h.labDone,_i)?$74bfa8:$729ca3);var _labels=["GRAINS","MINERAL MODEL","SAMPLE RECORD"];draw_set_halign(fa_center);rh_text(_x,324,_labels[_i],$152d3a,.55);draw_set_halign(fa_left);}
        rh_box(840,365,50,90,array_length(_h.labDone)==3?$6cba9a:$47616e);rh_text(835,463,"EXIT",$ecdfbc,.6);
        if(is_struct(_h.activeInstrument)){
            var _a=_h.activeInstrument;rh_box(155,125,650,345,$142e40);draw_set_halign(fa_center);rh_text(480,145,_h.labFindings[_a.index].title,$edcd99,1);draw_set_halign(fa_left);
            if(_a.index==0){for(var _i=0;_i<13;++_i){draw_set_color(rh_color(_i mod 2==0?$c6a47c:$afc7b4));draw_circle(370+(_i mod 5)*55,220+floor(_i/5)*30,8+(_i mod 3)*3,false);}}
            else if(_a.index==1){for(var _i=0;_i<8;++_i){draw_set_color(rh_color(_i mod 2==0?$99caba:$d9b586));draw_line_width(315+_i*42,292,315+_i*42,290-25-(_i mod 3)*25,13);}}
            else{rh_box(340,210,280,95,$c5d9c9);for(var _i=0;_i<3;++_i){draw_set_color(rh_color($3f756c));draw_line_width(370,230+_i*25,590,230+_i*25,5);}}
            rh_box(285,345,390,20,$536775);rh_box(285+(_a.target-.1)*390,335,78,40,$699d77);rh_box(285+_a.focus*390-5,330,10,50,$f6d9a7);rh_text(240,402,"A / D focus",$c8dfd3,.6);rh_text(665,420,"E / Enter: Capture",$f1ddb3,.65);
        }else if(is_struct(_h.labResult)){rh_box(100,85,760,105,$183342);rh_home_text(115,95,_h.labResult.result,1060,.65);rh_text(115,158,"TRAINING LAB - fictional model; source records in CITATIONS.md",$9ac6b9,.48);}
    }
    if(_h.phase=="recovery" || _h.phase=="celebration"){
        for(var _i=0;_i<4;++_i){var _person=_h.crew[_i],_colors= [ $e6ad83,$d6c9ad,$a8c4a2,$a9c9d0];rh_top_person(_person.x,_person.y,1,_h.phase=="recovery" && !_person.recovered,_colors[_i],_h.phase=="celebration",_h.time);draw_set_halign(fa_center);rh_text(_person.x,_person.y+12,_person.name,$f7edcf,.52);draw_set_halign(fa_left);}
    }
    if((_h.phase=="recovery" && _h.capsuleHatchOpen) || _h.phase=="celebration" || (_h.phase=="lab" && !is_struct(_h.activeInstrument)))rh_top_person(_h.actor.x,_h.actor.y,1,true,$df9b72,false,_h.time);
    rh_box(0,0,960,78,$122a3b);rh_text(24,9,_h.phase=="lab"?"TRAINING LAB":"HOMEWARD TOGETHER",$efd5a3,.75);rh_home_text(24,34,_h.objective,1250,.66);rh_text(840,10,"ESC Pause",$b3d3c5,.5);
    rh_box(0,493,960,47,$152b3a);rh_home_text(24,500,is_struct(_h.prompt)?_h.prompt.label:_h.message,1350,.57);
    if(_s.paused){draw_set_alpha(.8);rh_box(0,0,960,540,$102031);draw_set_alpha(1);draw_set_halign(fa_center);rh_text(480,235,"PAUSED",$f1d6ac,1.5);rh_text(480,305,"Escape resumes",$b8d7ca,.75);draw_set_halign(fa_left);}
}

function rh_title_update(_s,_input={}){
    if(_s.phase!="title")return;var _modes=["normal","hard","extreme"],_index=_s.mission.settings.difficulty=="normal"?0:(_s.mission.settings.difficulty=="hard"?1:2);
    if(pocket_flag(_input,"right") || pocket_flag(_input,"down"))rh_title_select(_s,_modes[(_index+1) mod 3]);
    if(pocket_flag(_input,"left") || pocket_flag(_input,"up"))rh_title_select(_s,_modes[(_index+2) mod 3]);
    var _p=variable_struct_exists(_input,"pointer")?_input.pointer:undefined,_click=is_struct(_p) && pocket_flag(_p,"pressed") && pocket_finite(_p.x) && pocket_finite(_p.y);
    if(_click)for(var _i=0;_i<3;++_i)if(point_in_rectangle(_p.x,_p.y,110+_i*250,240,340+_i*250,385))rh_title_select(_s,_modes[_i]);
    if(pocket_flag(_input,"interact") || (_click && point_in_rectangle(_p.x,_p.y,330,430,630,490)))rh_start(_s);
}

/// Instance-owned photo controller freezes world and consumes the dismissal frame.
function rh_controller_photo_tick(_photos,_s,_dt,_input={}){rh_photo_observe(_photos,_s);return rh_photo_tick(_photos,_s,_dt,_input);}
