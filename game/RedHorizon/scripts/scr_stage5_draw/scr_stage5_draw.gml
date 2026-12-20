function stage5_box(_x,_y,_w,_h,_color) {
    draw_set_color(_color);draw_roundrect(_x,_y,_x+_w,_y+_h,false);
}
function stage5_label(_text,_x,_y,_color) {
    draw_set_color(_color);draw_set_halign(fa_center);draw_text(_x,_y,_text);
}
function stage5_bar(_x,_y,_value,_color,_width) {
    stage5_box(_x,_y,_width,6,make_color_rgb(13,29,40));
    stage5_box(_x,_y,_width*clamp(_value/100,0,1),6,_color);
}
function stage5_draw(_s,_p,_started,_notes,_factIndex=0,_deep=false) {
    var _white=make_color_rgb(221,236,229),_teal=make_color_rgb(133,208,201),_gold=make_color_rgb(231,186,129),_muted=make_color_rgb(143,169,183);
    draw_clear(make_color_rgb(9,17,28));
    stage5_box(54,94,852,416,make_color_rgb(7,13,22));
    stage5_box(62,90,836,410,make_color_rgb(48,65,79));
    stage5_box(80,114,800,360,make_color_rgb(29,47,61));
    draw_set_color(make_color_rgb(42,61,74));for(var _i=0;_i<8;_i++)draw_line(90,150+_i*42,870,150+_i*42);
    stage5_box(340,116,260,96,make_color_rgb(8,17,27));
    stage5_box(348,124,244,80,make_color_rgb(151,95,78));
    draw_set_color(make_color_rgb(240,196,152));draw_circle(548,147,12,false);
    draw_set_color(make_color_rgb(112,80,85));draw_triangle(348,193,410,150,460,193,false);draw_triangle(438,204,530,160,592,204,false);
    draw_set_color(make_color_rgb(58,77,92));draw_line_width(470,124,470,203,5);
    stage5_box(191,144,98,66,make_color_rgb(18,35,47));
    stage5_box(201,153,27,44,_s.pressureRestored?_muted:_teal);stage5_box(239,153,27,44,_s.pressureRestored?_muted:_teal);
    stage5_label("AIR RESERVE",240,127,_muted);
    stage5_box(127,367,106,47,make_color_rgb(15,28,39));stage5_box(131,362,98,32,make_color_rgb(56,80,94));
    if(!_s.patchCarried&&!_s.leakSealed){stage5_box(150,345,61,32,_muted);stage5_box(156,350,12,21,_white);draw_set_color(_gold);draw_circle(190,360,11,false);draw_set_color(_muted);draw_circle(190,360,4,false);}
    stage5_label("SEAL KIT",180,419,_muted);
    stage5_box(679,136,102,67,make_color_rgb(20,37,50));
    if(_s.leakSealed) {stage5_box(703,147,55,43,_muted);stage5_box(699,153,63,7,_gold);stage5_box(699,178,63,7,_gold);stage5_label("SEALED",730,114,_teal);}
    else {
        draw_set_color(make_color_rgb(6,13,22));draw_circle(730,168,4,false);
        if(_s.sealProgress>0.5)stage5_box(711,160,38,16,_gold);
        draw_set_color(_white);for(var _j=0;_j<10;_j++){var _q=frac(_s.time*0.7+_j/10);draw_set_alpha((1-_q)*0.5);draw_line(733+_q*51,162+_q*26+_j mod 3*5,746+_q*50,160+_q*28+_j mod 3*5);}draw_set_alpha(1);
        stage5_label("HULL SEAL",730,114,_muted);
    }
    stage5_box(678,278,112,80,make_color_rgb(18,35,48));
    stage5_box(690,288,33,56,make_color_rgb(38,65,80));stage5_box(696,339-_s.water*0.43,21,_s.water*0.43,make_color_rgb(105,175,210));
    stage5_box(736,290,40,52,_s.mode=="oxygen"?_teal:_muted);stage5_label("O2",756,302,make_color_rgb(20,47,57));
    stage5_label("OXYGEN / OGA",735,258,_muted);
    stage5_box(417,277,106,82,make_color_rgb(20,38,50));
    for(var _j=0;_j<5;_j++)stage5_box(432+_j*15,292,9,44,_s.mode=="heat"?_gold:_teal);
    if(_s.insulationFixed){stage5_box(422,281,96,8,_gold);stage5_box(422,340,96,8,_gold);}
    stage5_label("HEAT",470,255,_muted);
    draw_set_color(_s.mode=="heat"?_gold:_muted);draw_line_width(470,365,470,410,4);draw_line_width(470,410,600,410,4);
    draw_set_color(_s.mode=="oxygen"?_teal:_muted);draw_line_width(735,365,735,410,4);draw_line_width(735,410,600,410,4);
    stage5_box(584,428,32,34,_gold);
    stage5_box(825,391,53,83,make_color_rgb(10,20,31));stage5_box(833,398,37,69,_s.allStable?_teal:make_color_rgb(39,59,74));
    stage5_label("CREW",852,371,_muted);stage5_box(102,478,755,4,_s.leakSealed?_teal:_gold);
    var _target=!_s.leakSealed?(_s.patchCarried?2:1):(!_s.pressureRestored?0:(_s.oxygen<76?3:(!_s.insulationFixed||_s.temperature<72?4:5)));
    var _obj=stage5_objects()[_target];
    if(point_distance(_p.x,_p.y,_obj.x,_obj.y)>65)stage5_label("v",_obj.x,_obj.y-85,_gold);
    // Original rounded astronaut, feet-centered and separate from task logic.
    stage5_box(_p.x-21,_p.y-34,11,27,_gold);
    stage5_box(_p.x-12,_p.y-16,10,18,_teal);stage5_box(_p.x+3,_p.y-16,10,18,_white);
    stage5_box(_p.x-15,_p.y-38,31,29,_white);stage5_box(_p.x-15,_p.y-54,33,29,_white);
    stage5_box(_p.x-6,_p.y-47,23,13,make_color_rgb(67,115,132));stage5_box(_p.x-2,_p.y-45,13,4,make_color_rgb(170,216,224));
    if(_s.patchCarried){stage5_box(_p.x+12,_p.y-28,22,18,_muted);stage5_box(_p.x+15,_p.y-28,7,15,_white);draw_set_color(_gold);draw_circle(_p.x+28,_p.y-20,5,false);}
    stage5_label("05 / A LITTLE BREATHING ROOM",225,26,_muted);
    var _label=!_s.leakSealed||!_s.pressureRestored?"CABIN PRESSURE":(_s.oxygen<76?"OXYGEN":"WARMTH");
    var _value=!_s.leakSealed||!_s.pressureRestored?_s.pressure:(_s.oxygen<76?_s.oxygen:_s.temperature);
    stage5_label(_label,145,54,_muted);stage5_bar(230,62,_value,_teal,150);
    if(!is_undefined(_s.prompt)&&!_s.paused) {
        var _pr=_s.prompt;stage5_box(_pr.x-92,_pr.y-20,184,26,make_color_rgb(9,22,35));stage5_label(_pr.key+"  "+_pr.label,_pr.x,_pr.y-17,_gold);
        if(stage5_near(_p)==3){stage5_bar(681,386,_s.water,_teal,100);stage5_bar(681,401,_s.battery,_gold,100);}
        if(stage5_near(_p)==4)stage5_bar(425,386,_s.battery,_gold,90);
    }
    if(_s.sealProgress>0&&!_s.leakSealed)stage5_bar(690,214,_s.sealProgress/1.8*100,_gold,80);
    if(_s.heaterProgress>0&&!_s.insulationFixed)stage5_bar(430,365,_s.heaterProgress/1.5*100,_gold,80);
    if(_s.messageTime>0&&_started&&!_s.paused&&_s.discoveryTime<=0)stage5_label(_s.message,480,491,_white);
    if(_s.discoveryTime>0&&_s.discoveryId!=""&&_started&&!_s.paused&&_s.phase!="complete") {
        var _card=stage5_discovery(_s.discoveryId);
        stage5_box(535,26,365,121,make_color_rgb(16,39,50));
        stage5_label("DISCOVERY / "+_card.title,717,36,_gold);
        draw_set_halign(fa_left);draw_set_color(_white);draw_text_ext(552,65,_card.fact,19,330);
        stage5_label("H to explore the science",717,123,_teal);
    }
    stage5_label("WASD move   E use / hold to repair   Esc pause   R retry   H help",480,521,_muted);
    if(!_started||_s.paused||_s.phase=="complete") {
        draw_set_alpha(0.92);draw_set_color(make_color_rgb(8,20,31));draw_rectangle(0,0,960,540,false);draw_set_alpha(1);
        stage5_label("JUNIOR ASTRONAUT / CHAPTER 05",480,145,_teal);
        stage5_label(!_started?"A LITTLE BREATHING ROOM":(_s.phase=="complete"?"A HOME AGAIN":"TAKE A BREATH"),480,220,_gold);
        stage5_label(!_started?"Enter the habitat":(_s.phase=="complete"?"Sealed. Air restored. Warm again.":"Escape to continue / R retry"),480,280,_white);
        if(!_started||_s.phase=="complete")stage5_label("ENTER / CLICK",480,350,_teal);
        if(_notes) {
            var _count=array_length(_s.discoveries);
            if(_count>0) {
                var _card=stage5_discovery(_s.discoveries[clamp(_factIndex,0,_count-1)]);
                stage5_label(_card.title,480,312,_gold);
                draw_set_halign(fa_left);draw_set_color(_white);draw_text_ext(160,345,_deep?_card.details:_card.fact,21,640);
                stage5_label("Left / Right discoveries   Tab deeper   H return",480,462,_teal);
            }else {
                stage5_label("Kapton tape + epoxy sealant for the hull leak.",480,310,_white);
                stage5_label("OGA makes oxygen. MLI wrap helps retain heat.",480,345,_white);
                stage5_label("Repair a system to unlock its NASA discovery!",480,385,_teal);
            }
            stage5_label("NASA source records included / all game rates are invented",480,493,_muted);
        }
    }
    draw_set_halign(fa_left);draw_set_alpha(1);draw_set_color(c_white);
}
