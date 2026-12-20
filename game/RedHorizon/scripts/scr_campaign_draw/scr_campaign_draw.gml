/// Native direct-play campaign visuals. Pixel equipment and rounded visor crew.
function rh_native_meter(_x,_y,_name,_value,_color) {
    rh_text(_x,_y,_name,$c7d5c8,.58);draw_set_halign(fa_right);rh_text(_x+120,_y,string(round(_value)),_color,.7);draw_set_halign(fa_left);
    rh_box(_x,_y+23,120,6,$354955);rh_box(_x,_y+23,clamp(_value,0,100)*1.2,6,_color);
}
function rh_native_machine(_x,_y,_kind,_active=false) {
    rh_box(_x-42,_y-40,84,48,$708c8b);rh_box(_x-37,_y-36,74,8,$b7cbb5);rh_box(_x-32,_y-23,64,21,$243e4d);
    rh_box(_x-28,_y-18,17,11,_active?$a8e2be:$ddb26c);rh_box(_x+1,_y-18,25,3,$96b5b2);rh_box(_x+1,_y-11,19,3,$96b5b2);
    rh_box(_x-34,_y+8,68,6,$344e59);rh_box(_x-31,_y+14,7,9,$273b49);rh_box(_x+25,_y+14,7,9,$273b49);
    draw_set_halign(fa_center);rh_text(_x,_y+32,_kind,$d5dac3,.72);draw_set_halign(fa_left);
}
function rh_campaign_room(_s,_showHatch=true) {
    draw_clear(rh_color($172b3b));rh_box(72,122,825,377,$314b55);
    for(var _i=0;_i<11;++_i)rh_box(85+_i*74,140,1,340,$46616a);
    for(var _j=0;_j<5;++_j)rh_box(85,145+_j*70,800,1,$46616a);
    rh_box(61,102,846,23,$afc0ae);rh_box(61,490,846,21,$91a99d);rh_box(61,125,22,365,$8caaa0);rh_box(886,125,22,365,$8caaa0);
    for(var _k=0;_k<8;++_k)rh_box(110+_k*104,480,54,4,$a3dbc1);
    rh_box(832,415,46,69,$203748);rh_box(835,418,40,6,$a4cdb3);
    if(_showHatch){draw_set_halign(fa_center);rh_text(855,494,"HATCH",$b8d8c4,.62);draw_set_halign(fa_left);}
}
function rh_campaign_draw(_s,_font,_leakFont=-1) {
    draw_set_font(_font);draw_set_alpha(1);draw_set_halign(fa_left);draw_set_valign(fa_top);
    var _c=_s.chapter;
    if(_s.phase=="radiation"){rh_radiation_draw(_s);return;}
    if(_s.phase=="ice" && _c.drillOpen){rh_pocket_draw(_c.driller);return;}
    if((_s.phase=="return" && _c.phase!="preflight") || _s.phase=="complete") {
        rh_return_journey_draw(_s);return;
    }
    if(_s.phase=="explore"){if(_s.chapter.phase=="surveying")rh_survey_draw(_s);else rh_explore_world_draw(_s);return;}
    if(_s.phase=="return"){rh_return_world_draw(_s);return;}
    if(_s.phase=="takeoff") {
        draw_clear(rh_color($172236));
        for(var _i=0;_i<65;++_i)rh_box((_i*137+41)mod 960,(_i*79+31)mod 390,2,2,$d8e4ce);
        draw_set_color(rh_color($9d695b));draw_ellipse(-300,390,1250,1200,false);
        draw_set_color(rh_color($c88d70));draw_ellipse(-300,380,1250,1180,true);
        var _rise=min(370,_s.phaseTime*26);rh_ship(500,445-_rise,true,_s.time);
        rh_top_person(230,425,1,0,$d8a877,true,_s.time);rh_top_person(285,440,1,0,$95c6b0,true,_s.time);
        return;
    }
    if(_s.phase=="greenhouse") {
        draw_clear(rh_color($303c3d));rh_box(70,125,820,370,$758c7b);rh_box(85,140,790,340,$294f49);
        for(var _i=0;_i<7;++_i)rh_box(105+_i*125,141,4,337,$b2c5ac);
        for(var _i=0;_i<5;++_i)rh_box(86,165+_i*75,788,3,$a9bea3);
        for(var _y=0;_y<3;++_y)for(var _x=0;_x<5;++_x) {
            var _px=205+_x*113,_py=230+_y*68;rh_box(_px-30,_py-12,60,27,$725d48);rh_box(_px-23,_py-21,46,12,$95bc79);rh_box(_px-14,_py-28,7,20,$bcda91);rh_box(_px+7,_py-26,8,18,$abc784);
        }
        for(var _i=0;_i<array_length(_c.config.damage);++_i)if(_c.found[_i]) {
            var _site=_c.config.damage[_i],_px=_site.x*.82+70,_py=_site.y*.6+120;
            draw_set_color(rh_color(_c.repaired[_i]?$9fe0b4:$f0bc75));draw_circle(_px,_py,15,true);
            rh_box(_px-9,_py-3,18,6,_c.repaired[_i]?$9fe0b4:$f0bc75);
        }
        var _dx=_c.drone.x*.82+70,_dy=_c.drone.y*.6+120;
        draw_set_color(rh_color($a6d5ba));draw_circle(_dx,_dy,55,true);
        rh_box(_dx-14,_dy-8,28,16,$d4d8b6);rh_box(_dx-7,_dy-5,14,9,$375d6b);
        for(var _i=0;_i<4;++_i){var _ox=(_i mod 2==0?-24:24),_oy=(_i<2?-17:17);rh_box(_dx+min(0,_ox),_dy+_oy/2,abs(_ox),3,$c6cbb2);draw_set_color(rh_color($d4dfbf));draw_ellipse(_dx+_ox-12,_dy+_oy-4,_dx+_ox+12,_dy+_oy+4,true);}
        rh_native_meter(720,80,"DRONE",_s.mission.resources.battery,$a9dcb9);
        rh_text(100,450,"Clues "+string(rh_native_count(_c.found))+" / 4",$cbdcc2,.85);return;
    }
    if(_s.phase=="solar") {
        draw_clear(rh_color($a66c55));
        for(var _i=0;_i<60;++_i)rh_box((_i*127+15)mod 960,130+(_i*73 mod 350),5,3,$855645);
        var _cfg=_c.config,_h=_cfg.grid.hatch;
        for(var _y=0;_y<_cfg.grid.rows;++_y)for(var _x=0;_x<_cfg.grid.columns;++_x){
            var _px=90+_x*108,_py=145+_y*68;rh_box(_px,_py,100,59,$6e665e);
            if(_x==_h.x && _y==_h.y){rh_box(_px+10,_py+7,75,44,$40595a);rh_box(_px+16,_py+12,63,6,$a7d8bf);continue;}
            var _reachable=abs(_x-_h.x)+abs(_y-_h.y)<=_cfg.grid.tetherTiles;
            if(!_reachable){rh_box(_px+8,_py+7,84,44,$8b6757);continue;}
            var _progress=0;for(var _i=0;_i<array_length(_c.tiles);++_i)if(_c.tiles[_i].x==_x && _c.tiles[_i].y==_y)_progress=_c.tiles[_i].progress;
            rh_box(_px+6,_py+6,88,45,$294c6d);for(var _j=0;_j<4;++_j)rh_box(_px+15+_j*20,_py+8,1,40,$69869c);
            draw_set_alpha((1-_progress)*.8);rh_box(_px+7,_py+7,86,43,$b58b6b);draw_set_alpha(1);
            if(_progress>=1)rh_box(_px+13,_py+12,16,3,$d5eccb);
        }
        for(var _i=0;_i<array_length(_c.connectors);++_i){var _site=_c.connectors[_i],_sx=140+_site.x*108,_sy=180+_site.y*68;rh_box(_sx-17,_sy-18,34,25,_site.repaired?$85d8b7:$e2b87e);rh_text(_sx-7,_sy-17,string(_i+1),$28464d,.55);}
        var _px=140+_c.x*108,_py=180+_c.y*68;
        draw_set_color(rh_color($f1c78c));draw_line_width(140+_h.x*108,180+_h.y*68,_px,_py,3);
        rh_top_person(_px,_py,1,0,$d5a972,false,_s.time);
        rh_native_meter(720,80,"SUIT",_c.suit,$aadfbd);rh_text(95,500,"Move to clear dust. E / Enter grabs the isolated plug.",$f1dabc,.63);return;
    }
    rh_campaign_room(_s);
    if(_s.phase=="leak") {
        rh_native_machine(240,200,"AIR RESERVE",_s.leak.pressureRestored);rh_native_machine(735,350,"OGA",_s.leak.task=="oxygen");rh_native_machine(470,350,"MLI + HEATER",_s.leak.task=="heat");
        if(!_s.leak.patchCarried && !_s.leak.leakSealed){rh_box(160,366,40,19,$ddb667);rh_box(170,360,20,6,$c5d3af);}
        if(_s.leak.heaterProgress>0 && !_s.leak.insulationFixed){rh_box(435,375,70,6,$203344);rh_box(435,375,70*_s.leak.heaterProgress/1.5,6,$a6dfb9);}
        rh_native_meter(375,80,"AIR",_s.leak.pressure,$bfd7ce);rh_native_meter(520,80,"OXYGEN",_s.leak.oxygen,$a5d5b7);rh_native_meter(665,80,"WARMTH",_s.leak.temperature,$e9c38c);
        draw_set_font(_leakFont>=0?_leakFont:_font);leak_demo_draw(_s.leak,_s.player,true,false);draw_set_font(_font);
    } else if(_s.phase=="ice") {
        rh_native_machine(240,220,"DRILL",_c.activeTask=="drill");rh_native_machine(480,330,"MELT + FILTER",_c.activeTask=="purifier");rh_native_machine(730,220,"OXYGEN",_c.activeTask=="oxygen");
        rh_native_machine(240,400,"DRINKING WATER",_c.crewReserve>=3);rh_text(385,80,"SHIP WATER "+string(round(_c.resources.water))+"  /  OXYGEN "+string(round(_c.resources.oxygen))+"  /  SAVED "+string(round(_c.crewReserve)),$c6dec5,.8);
    } else {
        var _names=[];
        switch(_s.phase){
            case "circuit":_names=["POWER TRACE","INVERTER","EARTH LINK"];break;
            case "garden":_names=["GROW TRAY","CREW MEAL","HEALTH CHECK"];break;
            case "comms":_names=["DISH CAMERA","RELAY ALIGNMENT","SEND REPORT"];break;
            case "explore":_names=["SEALED SAMPLE","WORK BAY","SAMPLE TOOLS"];break;
            default:_names=["WEATHER","CREW + SUPPLIES","LAUNCH CONTROL"];break;
        }
        rh_native_machine(240,220,_names[0]);rh_native_machine(470,350,_names[1]);rh_native_machine(730,220,_names[2]);
        if(_s.phase=="explore" && _c.spill)for(var _i=_c.cleaned;_i<4;++_i){rh_box(400+_i*35,410,20,12,$b29ac5);rh_box(409+_i*35,405,13,13,$c7afd3);}
        if((_s.phase=="comms" || _s.phase=="circuit") && _c.sent && !_c.reply)rh_text(335,427,"A reply is crossing space...",$b7d9c9,.85);
        if(_s.phase=="return")rh_text(360,420,_c.clear?"SAFE WEATHER WINDOW":"WAITING FOR SAFE WEATHER",_c.clear?$aaddb9:$ebc68f,.8);
    }
    rh_top_person(_s.player.x,_s.player.y,_s.player.facing,abs(_s.player.vx)+abs(_s.player.vy)>15,$df9b72,false,_s.time);
    if(_s.player.carrying=="patch")rh_box(_s.player.x+16,_s.player.y-17,17,12,$e4be78);
}
function rh_story_rect(_index,_count,_landing=false) {
    if(_landing)return {x:55,y:369,w:500,h:58};
    var _cols=(_count>2?2:1),_width=(_cols==2?348:710),_row=floor(_index/_cols),_col=_index mod _cols;
    return {x:125+_col*362,y:(_count<=1?430:370)+_row*60,w:_width,h:53};
}
function rh_campaign_overlay(_s,_font) {
    draw_set_font(_font);draw_set_alpha(1);draw_set_halign(fa_left);draw_set_valign(fa_top);
    var _drilling=_s.phase=="ice" && _s.chapter.drillOpen;
    if(_drilling && !_s.paused && is_undefined(_s.story))return;
    if(_s.phase!="title" && _s.phase!="complete") {
        var _stage=rh_stage(_s.phase),_colors=[ $b8dac8,$e9c992,$eca995 ];
        var _col=_colors[_stage.difficulty];
        rh_box(0,0,960,78,$172b3b);rh_text(24,11,"Stage "+_stage.number,_col,.8);rh_text(24,34,_stage.title,$f1e5c9,1.12);
        rh_text(785,15,"ESC  Pause",$d3d9c5,.7);rh_text(785,40,"R  Safe retry",$d3d9c5,.7);
        for(var _i=0;_i<3;++_i)rh_box(275+_i*12,15,6,6,_i<=_stage.difficulty?_col:$4a5f62);
        if(_s.phase=="descent")rh_native_meter(610,15,"FUEL",_s.ship.fuel,$eac98e);
        if(_s.phase=="radiation")rh_text(480,35,"TRAINING ALERT",$eac98e,.85);
    }
    if(!is_undefined(_s.prompt) && !_s.messagePriority && rh_hints_visible(_s) && !_s.paused && is_undefined(_s.story) && _s.phase!="complete") {
        var _q=_s.prompt,_x=clamp(_q.x,170,790),_y=clamp(_q.y,140,460);
        if(_s.phase=="radiation"){_x=290;_y=438;}
        rh_box(_x-160,_y-5,320,39,$193342);rh_box(_x-151,_y+2,63,26,$ead0a2);
        rh_text(_x-145,_y+5,variable_struct_exists(_q,"key") && _q.key=="HOLD E"?"HOLD E":"E/ENTER",$243b49,.5);rh_text(_x-77,_y+2,_q.label,$f1e7ca,.75);
    }
    if(_s.messageTime>0 && (_s.messagePriority || is_undefined(_s.prompt)) && !_s.paused && is_undefined(_s.story) && _s.phase!="complete" && !(is_struct(_s.discovery) && variable_struct_exists(_s,"leak") && _s.leak.discoveryTime>0)) {
        rh_box(150,465,660,59,$1b3441);draw_set_color(rh_color($ead9b7));draw_text_ext_transformed(165,471,_s.message,25,840,.75,.75,0);
    }
    if(_s.phase!="leak" && is_struct(_s.discovery) && variable_struct_exists(_s,"leak") && _s.leak.discoveryTime>0 && is_undefined(_s.prompt) && !_s.paused && is_undefined(_s.story)) {
        rh_box(100,412,760,111,$203b49);rh_text(120,422,_s.discovery.title+"   H / Learn more",$e2cc8f,.78);
        draw_set_color(rh_color($d1e2d0));draw_text_ext(120,454,_s.discovery.fact,25,720);
    }
    if(_s.phase!="leak" && is_struct(_s.discovery) && _s.discoveryTime>0 && is_undefined(_s.prompt) && !_s.paused && is_undefined(_s.story)){
        rh_box(100,412,760,111,$203b49);rh_text(120,422,_s.discovery.title+"   H / Journal",$e2cc8f,.78);
        draw_set_color(rh_color($d1e2d0));draw_text_ext_transformed(120,454,_s.discovery.fact,25,900,.8,.8,0);
    }
    if(_s.paused) {
        draw_set_alpha(.92);rh_box(130,100,700,370,$172c3b);draw_set_alpha(1);
        rh_text(170,132,"Take your time.",$f0dbb9,1.6);rh_text(170,198,"ESC  Resume       R  Retry this map",$d6dfcc,.9);
        rh_text(170,240,"Difficulty stays fixed for this mission. Replay chooses a new mode.",$d1ddca,.85);
        rh_text(170,276,"H  Later hints: "+(_s.mission.settings.hints?"ON":"OFF")+"    /    E or Enter uses equipment",$d1ddca,.75);
        rh_text(170,321,"Current: "+rh_difficulty_rules(_s.mission.settings.difficulty).label+". New missions explore fresh ice layouts.",$d1ddca,.65);
        rh_text(170,365,"Difficulty rules are invented game balance. Rescue stays available.\nH cycles NASA cards during play. P opens their source.\nFull public source list: included CITATIONS.md.",$a7c0b9,.55);return;
    }
    if(!is_undefined(_s.story)) {
        var _story=_s.story,_count=array_length(_story.choices);
        if(_story.id=="landing") {
            // Jack's card leaves all four working crew actors and names visible.
            rh_box(35,155,540,295,$203b49);rh_text(55,173,_story.speaker,$acd2c2,.85);
            rh_crew_portrait(_story.speaker,539,183);
            draw_set_color(rh_color($f2e5ca));draw_text_ext(55,209,_story.text,26,500);
            var _rect=rh_story_rect(0,1,true);rh_box(_rect.x,_rect.y,_rect.w,_rect.h,$536d68);
            rh_text(67,376,_story.choices[0].label,$f3e5c7,.82);rh_text(67,402,"ENTER / E    WASD moves",$b7d0c3,.65);return;
        }
        draw_set_alpha(.55);rh_box(0,78,960,462,$112333);draw_set_alpha(1);rh_box(100,155,760,370,$203b49);
        rh_text(125,174,_story.speaker,$acd2c2,.85);draw_set_color(rh_color($f2e5ca));
        rh_crew_portrait(_story.speaker,817,181);draw_set_color(rh_color($f2e5ca));
        if(_story.id=="discovery:read")draw_text_ext_transformed(125,210,_story.text,29,1014,.7,.7,0);
        else draw_text_ext(125,210,_story.text,29,710);
        for(var _i=0;_i<_count;++_i) {
            var _rect=rh_story_rect(_i,_count),_choice=_story.choices[_i],_selected=_i==_s.storyChoice;
            rh_box(_rect.x,_rect.y,_rect.w,_rect.h,_choice.disabled?$293e48:(_selected?$536d68:$344e59));
            if(_selected){draw_set_color(rh_color($ecd0a1));draw_rectangle(_rect.x,_rect.y,_rect.x+_rect.w,_rect.y+_rect.h,true);}
            rh_text(_rect.x+12,_rect.y+7,_choice.label,_choice.disabled?$758d8b:$f3e5c7,.82);
            if(_count<=2 && _choice.detail!="")rh_text(_rect.x+12,_rect.y+29,_choice.detail,$b7d0c3,.65);
        }
        rh_text(125,503,"Arrows choose. ENTER or E confirms. The crew is listening.",$9fbdb3,.65);return;
    }
    if(_s.phase=="complete") {
        draw_set_alpha(1);rh_box(100,90,760,435,$182e3f);draw_set_alpha(1);
        if(!_s.credits && _s.endingCard<0){rh_text(170,170,"We made it.",$f0d8ad,2);rh_text(170,255,"A home restored. Everyone safely home.",$d6dfc9,1);rh_text(170,355,"ENTER  Hear from our crew",$accfbb,1);rh_text(170,410,rh_difficulty_rules(_s.mission.settings.difficulty).label+" mission: "+string(rh_mission_stars(_s))+" / 3 stars",$e4c994,.85);}
        else if(!_s.credits){
            var _cards=rh_ending_callbacks(_s),_card=_cards[_s.endingCard];rh_crew_portrait(_card.speaker,790,150);
            rh_text(140,124,_card.speaker,$c5dfcb,.85);rh_text(140,168,_card.title,$f0d8ad,1.1);draw_set_color(rh_color($d6dfc9));
            draw_text_ext_transformed(140,224,_card.text,28,850,.8,.8,0);rh_text(140,440,"ENTER  Continue together",$accfbb,.9);
        }
        else {
            rh_text(160,110,"FIVE MINDS. ONE MISSION.",$e5c692,1.1);
            var _names=["Shreyans","Aaditya","Sudarshan","Ansh","Muskaan"],_roles=["Mission direction, opening and integration","Ice, water and oxygen systems","Greenhouse inspection and science exploration","Cabin leak, oxygen and heating","Solar panels and tethered exploration"];
            for(var _i=0;_i<5;++_i){rh_text(160,162+_i*54,_names[_i],$eedbbe,.9);rh_text(185,188+_i*54,_roles[_i],$b6d1c1,.65);}
            rh_text(160,438,"NASA Space Apps / Junior Astronaut Mission Trainer",$adbbb7,.7);
            rh_text(160,473,"ENTER  Another mission      Codex coding assistance",$c8d1b9,.8);
        }
    }
}

function rh_explore_world_draw(_s) {
    var _c=_s.chapter;rh_campaign_room(_s,false);
    rh_native_machine(280,180,_c.phase=="planning"?"SHORT SURVEY":"");rh_native_machine(700,180,_c.phase=="planning"?"LONG SURVEY":"");
    if(_c.phase=="planning"){draw_set_halign(fa_center);rh_text(280,230,"16 battery / +5 science",$d2ddbd,.65);rh_text(700,230,"40 battery / +12 science",$d2ddbd,.65);draw_set_halign(fa_left);}
    rh_native_machine(150,400,"CHARGE",is_struct(_c.process) && _c.process.kind=="charge");
    rh_native_machine(730,365,"SAMPLE",_c.flags.sampleSealed);
    rh_native_machine(485,320,"VACUUM",_c.phase=="cleanup");
    rh_native_machine(850,450,"REPORT",_c.phase=="report");
    rh_text(92,188,"NASA",$a7d2bc,.65);
    for(var _i=0;_i<array_length(_c.targets);++_i) {
        var _t=_c.targets[_i];if(!_t.active)continue;
        draw_set_color(rh_color($b99dd9));draw_circle(_t.x,_t.y,_t.radius,false);
        rh_box(_t.x-3,_t.y-3,6,6,$ead4ef);
    }
    for(var _i=0;_i<array_length(_c.shots);++_i){var _q=_c.shots[_i];draw_set_color(rh_color($d7ece1));draw_line(_q.x-10,_q.y,_q.x+10,_q.y);draw_line(_q.x,_q.y-10,_q.x,_q.y+10);}
    if(is_struct(_c.process)) {
        var _p=_c.process,_x=480,_y=105;rh_box(_x-100,_y,200,8,$284551);rh_box(_x-100,_y,200*_p.progress,8,$b6dfbd);
        rh_text(380,80,_p.kind=="survey"?"DRONE SURVEY":(_p.kind=="seal"?"SEALING SAMPLE":"CHARGING"),$d9d8bc,.7);
    }
    rh_route_draw(_s);rh_top_person(_s.player.x,_s.player.y,_s.player.facing,abs(_s.player.vx)+abs(_s.player.vy)>15,$df9b72,false,_s.time);
    var _target=variable_struct_get(_c.objects,_c.targetId);
    if(point_distance(_s.player.x,_s.player.y,_target.x,_target.y)>70){draw_set_color(rh_color($f0d3a1));draw_triangle(_target.x-7,_target.y-67,_target.x+7,_target.y-67,_target.x,_target.y-59,false);}
}
function rh_return_world_draw(_s) {
    var _c=_s.chapter;rh_campaign_room(_s);
    rh_native_machine(185,185,"WEATHER",_c.readiness.weather);rh_native_machine(475,345,"FINITE RETURN CACHE",_c.readiness.supplies);rh_native_machine(720,185,"CREW CHECK",_c.readiness.crew);
    rh_ship(825,425,false,_s.time);rh_text(770,450,"RETURN SHIP",$e2d5b2,.7);rh_text(92,388,"NASA",$a7d2bc,.65);
    var _names=["WEATHER","SUPPLIES","CREW"],_ready=[_c.readiness.weather,_c.readiness.supplies,_c.readiness.crew];
    for(var _i=0;_i<3;++_i){rh_box(330+_i*140,85,10,10,_ready[_i]?$a6ddbb:$d3a473);rh_text(347+_i*140,80,_names[_i],$d2dbbd,.65);}
    if(is_struct(_c.process)){rh_box(365,420,230,8,$284551);rh_box(365,420,230*_c.process.progress,8,$b6dfbd);}
    rh_top_person(_s.player.x,_s.player.y,_s.player.facing,abs(_s.player.vx)+abs(_s.player.vy)>15,$df9b72,false,_s.time);
}
function rh_return_journey_draw(_s) {
    var _c=_s.chapter,_travel=variable_struct_exists(_c,"journeyProgress")?_c.journeyProgress:1;
    draw_clear(rh_color($172236));for(var _i=0;_i<65;++_i)rh_box((_i*137+41)mod 960,(_i*79+31)mod 500,2,2,$d8e4ce);
    var _mx=100-_travel*350;draw_set_color(rh_color($b97b61));draw_ellipse(_mx-180,290,_mx+180,650,false);
    var _ex=1080-_travel*360,_ey=190,_size=85;draw_set_color(rh_color($447eb2));draw_circle(_ex,_ey,_size,false);
    draw_set_color(rh_color($83bc9a));draw_ellipse(_ex-35,_ey-55,_ex+5,_ey+16,false);draw_ellipse(_ex+8,_ey+12,_ex+44,_ey+50,false);
    rh_ship(400+_travel*170,340-_travel*95,true,_s.time);
    if(_s.phase!="complete"){
        draw_set_halign(fa_center);rh_text(480,445,_c.phase=="departing"?"Goodbye, red home.":(_c.phase=="arrived"?"Hello, blue home.":"A long journey, shown quickly."),$eedabd,1.15);
        rh_text(480,486,"Real Mars journeys take months. This story compresses the trip.",$b8cfc6,.75);draw_set_halign(fa_left);
    }
}
function rh_pocket_draw(_d) {
    draw_clear(rh_color($372d34));rh_box(0,0,960,145,$1d3341);rh_box(0,145,960,35,$b68d65);
    rh_box(0,180,960,294,$715748);rh_box(0,285,960,82,$624c42);rh_box(0,367,960,107,$594440);
    rh_text(40,16,"Stage 7 / Down below",$efd49c,1.1);rh_text(40,53,"One free scan. Pipes cost credits.",$d1ddd1,.7);
    rh_text(620,18,"ICE "+string_format(_d.collected,0,1)+" / 7",$a7d8da,.9);rh_text(620,50,"POWER "+string_format(_d.power,0,1),$d7c28d,.75);
    var _ui=pocket_ui(),_keys=variable_struct_get_names(_ui);
    for(var _i=0;_i<array_length(_keys);++_i){var _k=_keys[_i],_b=variable_struct_get(_ui,_k);rh_box(_b.x,_b.y,_b.w,_b.h,_k==_d.tool?$6a887b:$344b58);rh_text(_b.x+8,_b.y+6,_k=="scan"?"SCAN "+string(_d.scansRemaining)+"/1":_b.label,$e8dfc6,.65);}
    rh_text(400,104,"TRY "+string(_d.attempt)+"   CREDITS "+string_format(_d.budget,0,0),$d9c391,.68);
    for(var _i=0;_i<array_length(_d.notes);++_i){var _n=_d.notes[_i];draw_set_color(rh_color($93775f));draw_circle(_n.x,_n.y,_n.radius,false);}
    for(var _i=0;_i<array_length(_d.pipes);++_i){var _p=_d.pipes[_i];draw_set_color(rh_color($93775f));draw_line_width(_p.x1,_p.y1,lerp(_p.x1,_p.x2,_p.progress),lerp(_p.y1,_p.y2,_p.progress),52);}
    for(var _i=0;_i<array_length(_d.pockets);++_i){var _p=_d.pockets[_i];if(!_p.known)continue;draw_set_color(rh_color(_p.remaining>0?$a6d0d9:$62777b));draw_ellipse(_p.x-_p.rx,_p.y-_p.ry,_p.x+_p.rx,_p.y+_p.ry,false);}
    for(var _i=0;_i<array_length(_d.rocks);++_i){var _r=_d.rocks[_i];if(!_r.known)continue;draw_set_color(rh_color($34323b));draw_ellipse(_r.x-_r.rx,_r.y-_r.ry,_r.x+_r.rx,_r.y+_r.ry,false);}
    for(var _i=0;_i<array_length(_d.pipes);++_i){var _p=_d.pipes[_i];draw_set_color(rh_color(_p.blocked?$bd9e82:$dfcca2));draw_line_width(_p.x1,_p.y1,lerp(_p.x1,_p.x2,_p.progress),lerp(_p.y1,_p.y2,_p.progress),6);}
    for(var _i=0;_i<array_length(_d.nodes);++_i){var _n=_d.nodes[_i];if(_n.rig){
        // Original central pressure habitat, airlock and solar wing.
        draw_set_color(rh_color($d9ded0));draw_ellipse(_n.x-44,129,_n.x+44,187,false);
        rh_box(_n.x-48,161,100,10,$78898d);rh_box(_n.x-44,166,88,21,$715748);
        rh_box(_n.x-13,140,26,24,$a6b4ac);rh_box(_n.x-8,145,16,18,$1e3c4c);rh_box(_n.x-5,149,10,5,$a3dce0);
        rh_box(_n.x-34,145,15,9,$407487);rh_box(_n.x+21,145,15,9,$407487);
        rh_box(_n.x+49,141,7,24,$9caba9);rh_box(_n.x+55,141,48,18,$284d68);rh_box(_n.x+58,149,43,2,$93bec4);
    }else if(_n.drilled){draw_set_color(rh_color($e7d7b1));draw_circle(_n.x,_n.y,5,false);}}
    draw_set_color(rh_color($e7efd2));draw_line(_d.cursor.x-9,_d.cursor.y,_d.cursor.x+9,_d.cursor.y);draw_line(_d.cursor.x,_d.cursor.y-9,_d.cursor.x,_d.cursor.y+9);
    if(_d.collected<_d.goal){draw_set_color(rh_color($e5dfc9));draw_text_ext(40,485,_d.message,25,880);}
    if(_d.collected>=_d.goal){
        draw_set_alpha(.94);rh_box(175,212,610,190,$163545);draw_set_alpha(1);draw_set_halign(fa_center);
        rh_text(480,233,"VICTORY",$f2db95,1.4);rh_text(480,287,"Sufficient water has been obtained.",$e4eed5,.88);
        rh_box(338,340,284,38,$4a7568);rh_text(480,347,"CONTINUE · E",$fff0c8,.85);draw_set_halign(fa_left);
    }
}
