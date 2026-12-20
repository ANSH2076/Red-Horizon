/// Original code-native pixel art. No external image dependencies.
function rh_color(_rgb) { return make_color_rgb((_rgb >> 16)&255,(_rgb >> 8)&255,_rgb&255); }
function rh_box(_x,_y,_w,_h,_color) {
    draw_set_color(rh_color(_color)); draw_rectangle(floor(_x),floor(_y),floor(_x+_w),floor(_y+_h),false);
}
function rh_text(_x,_y,_text,_color,_scale) {
    draw_set_color(rh_color(_color)); draw_text_transformed(_x,_y,_text,_scale,_scale,0);
}
function rh_ship(_x,_y,_thrust,_time) {
    rh_box(_x-32,_y-60,64,42,$d3cab5); rh_box(_x-24,_y-84,48,24,$f0ddbe);
    rh_box(_x-17,_y-78,34,19,$284b62); rh_box(_x-11,_y-75,14,5,$8cd4db);
    rh_box(_x-33,_y-54,66,9,$d87952); rh_box(_x-36,_y-29,8,24,$71757b);
    rh_box(_x+28,_y-29,8,24,$71757b); rh_box(_x-47,_y-5,24,5,$343f4b); rh_box(_x+24,_y-5,24,5,$343f4b);
    rh_box(_x-20,_y-19,40,12,$4e565a); rh_box(_x-12,_y-7,24,7,$253442);
    if (_thrust) {
        var _flame=24+abs(sin(_time*39))*18;
        draw_set_color(rh_color($f69a4f)); draw_triangle(_x-13,_y,_x+13,_y,_x,_y+_flame,false);
        draw_set_color(rh_color($fff0ae)); draw_triangle(_x-7,_y,_x+7,_y,_x,_y+_flame*.65,false);
    }
}
function rh_battery(_x,_y) {
    rh_box(_x-12,_y-25,24,25,$203841); rh_box(_x-7,_y-30,14,5,$cab696);
    rh_box(_x-8,_y-20,16,16,$e2b74c); rh_box(_x-2,_y-17,4,10,$263b43);
    rh_box(_x-5,_y-14,10,4,$263b43);
}
function rh_crew_portrait(_speaker,_x,_y) {
    var _crew=rh_crew_roster();
    for(var _i=0;_i<array_length(_crew);++_i)if(string_pos(_crew[_i].name,_speaker)>0){
        var _p=_crew[_i];rh_box(_x-23,_y-23,46,46,_p.accent);rh_box(_x-19,_y-20,38,41,_p.color);
        rh_box(_x-15,_y-14,30,27,$365c6a);rh_box(_x-11,_y-11,22,23,_p.skin);rh_box(_x-11,_y-13,22,6,_p.hair);
        rh_box(_x-7,_y-2,3,3,$302f39);rh_box(_x+5,_y-2,3,3,$302f39);rh_box(_x-4,_y+7,10,2,$754b40);
        if(_p.name=="Noah"){draw_set_color(rh_color($476579));draw_rectangle(_x-10,_y-4,_x,_y+2,true);draw_rectangle(_x+2,_y-4,_x+12,_y+2,true);}
        return;
    }
}
function rh_draw_flight(_s,_font) {
    draw_set_alpha(1); draw_set_font(_font); draw_set_halign(fa_left); draw_set_valign(fa_top);
    var _cx=floor(_s.camera.x);
    draw_clear(rh_color($151c30));
    // Sky, enormous distant scarps, a quiet thin atmosphere.
    for (var _band=0; _band<24; ++_band) {
        draw_set_color(merge_color(rh_color($151c30),rh_color($c97c65),_band/23));
        draw_rectangle(0,_band*20,960,_band*20+20,false);
    }
    for (var _star=0; _star<47; ++_star) {
        var _sx=(_star*193+37) mod 960; var _sy=(_star*71+17) mod 220;
        rh_box(_sx,_sy,(_star mod 5==0 ? 2 : 1),1,$c7c5c4);
    }
    draw_set_color(rh_color($d8a179)); draw_circle(758-_cx*.025,104,35,false);
    for (var _ridge=0; _ridge<8; ++_ridge) {
        var _rx=_ridge*220-130-_cx*.12;
        draw_set_color(rh_color($8d594f)); draw_triangle(_rx,440,_rx+140,205+(_ridge mod 3)*38,_rx+310,440,false);
        draw_set_color(rh_color($a96750)); draw_triangle(_rx+140,205+(_ridge mod 3)*38,_rx+190,440,_rx+310,440,false);
    }
    matrix_set(matrix_world,matrix_build(0,-_s.camera.y,0,0,0,0,1,1,1));
    rh_box(0,440,960,100,$ad634d); rh_box(0,486,960,234,$c17b53);
    for (var _rock=0; _rock<70; ++_rock) {
        var _rx=(_rock*149) mod 3400-_cx; var _ry=526+(_rock*31 mod 80);
        rh_box(_rx,_ry,4+_rock mod 13,2+_rock mod 5,$925b48);
    }
    // Two broad physical landing choices, both lead to the habitat.
    var _pads=[650,1850];
    for (var _pad=0; _pad<2; ++_pad) {
        var _px=_pads[_pad]-_cx;
        rh_box(_px-180,516,360,7,$52565c); rh_box(_px-165,519,330,3,$c1b9a5);
        for (var _light=0; _light<7; ++_light) rh_box(_px-160+_light*53,508,6,8,$a5f2c8);
        if (_s.phase=="descent") rh_text(_px-70,466,_pad==0 ? "BACKUP PAD" : "HABITAT PAD",$fff0d3,.75);
    }
    var _blocks=[{x:1100,y:490,w:90},{x:1510,y:480,w:110},{x:1670,y:498,w:100}];
    for (var _j=0; _j<3; ++_j) {
        var _b=_blocks[_j];
        rh_box(_b.x-_cx,_b.y,_b.w,520-_b.y,$89594b); rh_box(_b.x-_cx,_b.y,_b.w,4,$dca47a);
    }
    // Habitat: recognizable doorway and large protective shell.
    rh_box(2190-_cx,334,960,186,$323e49); rh_box(2203-_cx,319,925,26,$b3afa1);
    rh_box(2203-_cx,344,925,8,$d5ccb5); rh_box(2198-_cx,360,44,160,$8b8e86);
    rh_box(2210-_cx,388,28,132,$263748); rh_box(2216-_cx,398,15,17,_s.tasks.batteryDelivered ? $82e3c9 : $ecaa61);
    rh_box(2130-_cx,482,23,38,$344651); rh_box(2135-_cx,487,13,12,_s.tasks.batteryDelivered ? $8ce5d3 : $edc15c);
    // Original lander stays in the world after touchdown.
    var _world=matrix_get(matrix_world);
    matrix_set(matrix_world,matrix_build(_s.ship.x-_cx,_s.ship.y-_s.camera.y,0,0,0,_s.opening.bank*8,1,1,1));
    rh_ship(0,0,_s.ship.thrusting || _s.opening.enginePulse>.3,_s.time);matrix_set(matrix_world,_world);
    if(_s.phase=="descent") {
        var _gates=rh_approach_gates(),_active=_s.flight.gateIndex;
        for(var _i=_active;_i<array_length(_gates);++_i) {
            var _gate=rh_flight_gate(_s,_i),_gx=_gate.x-_cx,_current=_i==_active;
            draw_set_alpha(_current?.9:.22);draw_set_color(rh_color(_current?$d2edc2:$d5c6a4));
            draw_circle(_gx,_gate.y,_gate.radius,true);draw_circle(_gx,_gate.y,_gate.radius-5,true);
            if(_i+1<array_length(_gates))draw_line(_gx,_gate.y,_gates[_i+1].x-_cx,_gates[_i+1].y);
            draw_set_alpha(1);
            if(_current){draw_set_halign(fa_center);rh_text(_gx,_gate.y-12,string(_i+1),$f8edc8,.85);draw_set_halign(fa_left);}
        }
    }
    matrix_set(matrix_world,matrix_build_identity());
    if(_s.phase=="descent" && _s.opening.dust>.005){
        draw_set_alpha(_s.opening.dust*.55);rh_box(0,78,960,446,$b88969);draw_set_alpha(1);
        for(var _i=0;_i<18;++_i){var _dx=(_i*149+_s.time*22)mod 960,_dy=105+(_i*47 mod 365);draw_set_alpha(_s.opening.dust*.35);rh_box(_dx,_dy,22+_i mod 19,2,$e4bb8e);}
        draw_set_alpha(1);
    }
    // Thin letterbox, one currently relevant resource and contextual hint.
    rh_box(0,0,960,35,$151c30); rh_box(0,528,960,12,$151c30);
    rh_text(24,8,"RED HORIZON",$e5c5a3,.75);
    if (_s.phase=="descent") {
        rh_text(25,52,"FUEL",$f1dfbf,.7); rh_box(26,76,100,4,$4d4650); rh_box(26,76,_s.ship.fuel,4,$edbe76);
        rh_text(26,92,"A / D   STEER\nSPACE   PULSE ENGINE",$f1dfbf,.75);
        var _gates=rh_approach_gates(),_index=_s.flight.gateIndex;
        rh_text(600,92,"BEACONS "+string(_s.flight.gatesPassed)+" / "+string(array_length(_gates)), $d4eac4,.8);
        rh_text(600,118,_index<array_length(_gates)?_gates[_index].label:"Either pad is safe",$f1dfbf,.75);
        if (_s.ship.fault) rh_text(600,148,"BOOSTER HICCUP",$ffe3a4,.8);
        else if (_s.flare) rh_text(600,148,"RESERVE ASSIST",$c3f6df,.8);
    }
    if (_s.phase!="title") rh_text(820,8,"ESC  PAUSE",$d9c6af,.7);

    if (_s.phase=="title") {
        draw_set_alpha(.4); rh_box(0,0,960,540,$121927); draw_set_alpha(1);
        draw_set_halign(fa_center);
        rh_text(480,92,"RED HORIZON",$ffe3bd,2.1);
        rh_text(480,167,"CHOOSE YOUR MISSION",$eed5bb,1);
        var _modes=["normal","hard","extreme"],_descriptions=["Wide beacons. More supplies. Time to learn.","Narrower beacons. Plan each repair.","Tight paths. Make every supply count."];
        for(var _i=0;_i<3;++_i){var _selected=_s.mission.settings.difficulty==_modes[_i];rh_box(110+_i*250,240,230,145,_selected?$416f6c:$243b4d);rh_text(225+_i*250,257,string(_i+1)+"  "+string_upper(_modes[_i]),$f0d8b4,.95);rh_text(225+_i*250,309,_i==0?"Wide beacons / More supplies":(_i==1?"Plan each repair":"Every supply counts"),$bdd7ca,.48);rh_text(225+_i*250,349,_selected?"SELECTED":"Click to select",$e9d49d,.65);}
        rh_box(330,430,300,60,$547f70);rh_text(480,447,"E / ENTER: BEGIN",$fff0d2,.9);
        rh_text(480,505,"Arrows or1 /2 /3 choose. Click a mode, then Begin.",$d7dbbd,.6);
        draw_set_halign(fa_left);
    }


}

/// Original rounded pressure-suit character for the overhead floor plan.
function rh_top_person(_x,_y,_facing,_walk,_accent,_wave,_time) {
    var _step=round(sin(_time*13)*3*_walk);
    draw_set_alpha(.3); draw_set_color(rh_color($122230));
    draw_ellipse(_x-17,_y-6,_x+18,_y+7,false); draw_set_alpha(1);
    rh_box(_x-19,_y-35,9,24,$334955);
    rh_box(_x-13,_y-43,24,5,$e5dbca); rh_box(_x-17,_y-38,33,29,$e5dbca);
    rh_box(_x-13,_y-11,25,7,_accent);
    rh_box(_x-11,_y-4,9,8+_step,$b5c1bd); rh_box(_x+4,_y-4,9,8-_step,$d6ddce);
    rh_box(_x-13,_y+1+_step,12,5,$2b4351); rh_box(_x+3,_y+1-_step,12,5,$2b4351);
    rh_box(_x-7+_facing*2,_y-32,24,15,$1b384b);
    rh_box(_x-3+_facing*2,_y-30,16,6,$8ed1d4); rh_box(_x+1+_facing*2,_y-29,10,2,$d0f0e5);
    rh_box(_x+15,_y-21-(_wave ? 13 : 0),5,12,$e5dbca);
}
function rh_draw(_s,_font) {
    if ((_s.phase=="leak" || _s.phase=="complete") && variable_struct_exists(_s,"leak")) {
        draw_set_font(_font); draw_set_valign(fa_top);
        stage5_draw(_s.leak,_s.player,true,_s.notes); return;
    }
    if (_s.phase=="title" || _s.phase=="descent") { rh_draw_flight(_s,_font); return; }
    draw_set_alpha(1); draw_set_font(_font); draw_set_halign(fa_left); draw_set_valign(fa_top);
    draw_clear(rh_color($142532));
    var _inside=(_s.phase=="interior" || _s.phase=="handover");
    if (!_inside) {
        // Overhead Mars yard: the landing route is a navigable floor plan.
        rh_box(0,100,960,440,$a5684e);
        for (var _i=0; _i<70; ++_i) {
            var _rx=(_i*137+31) mod 960; var _ry=145+(_i*61 mod 365);
            rh_box(_rx,_ry,3+_i mod 13,2+_i mod 4,$895442);
        }
        rh_box(65,350,190,123,$624f4b); rh_box(75,359,170,101,$8d7160);
        rh_box(540,350,150,123,$695752); rh_box(550,360,130,103,$92765e);
        rh_box(83,365,8,8,$b4e3ca); rh_box(227,444,8,8,$b4e3ca);
        rh_box(552,365,8,8,$b4e3ca); rh_box(669,444,8,8,$b4e3ca);
        var _landerX=(_s.ship.x>1250 ? 600 : 145);
        rh_ship(_landerX,405,false,_s.time);
        // Solid equipment crates require walking around them, with no jump.
        rh_box(350,320,90,60,$615853); rh_box(350,320,90,9,$ba9476);
        rh_box(360,336,70,4,$2c464c); rh_box(360,359,70,4,$2c464c);
        rh_box(500,210,80,55,$5c6159); rh_box(500,210,80,8,$a9ac8a);
        rh_box(510,226,60,20,$334e53);
        // Cable and bright socket lead the player toward the single airlock.
        rh_box(240,410,496,4,$4c493e); rh_box(735,350,4,63,$4c493e);
        rh_box(735,325,48,44,$2b444b); rh_box(746,334,26,22,_s.tasks.batteryDelivered ? $8ed7b9 : $e8bd58);
        rh_box(718,115,215,190,$334955); rh_box(728,110,195,13,$bbc2b2);
        rh_box(745,145,160,77,$1f3648); rh_box(780,235,44,57,$192f3d);
        rh_box(783,242,38,9,_s.tasks.batteryDelivered ? $84dcc1 : $d7a65e);
        rh_box(35,140,3,365,$d39a6d); rh_box(920,140,3,365,$d39a6d);
        if (!_s.tasks.batteryDelivered && _s.player.carrying!="battery") rh_battery(_s.batteryX,_s.batteryY);
        rh_text(37,113,"MARS / ARRIVAL YARD",$efd6b5,.75);
        if(_s.crewVisible) {
            // Small work props make each crew role visible without adding collisions.
            rh_box(699,393,29,8,$bd704c);rh_box(704,389,3,8,$dfd9c0);rh_box(715,389,3,8,$dfd9c0);
            rh_box(604,302,30,10,$687981);rh_box(607,298,7,6,$bcb5a2);rh_box(620,297,9,7,$998473);
            rh_box(880,449,25,14,$50746c);rh_box(886,441,3,14,$a8c4a2);rh_box(894,444,3,11,$a8c4a2);
            rh_box(907,314,3,25,$c8ccba);draw_set_color(rh_color($c8ccba));draw_circle(908,310,8,true);
            var _crew=rh_crew_roster();
            for(var _i=0;_i<array_length(_crew);++_i){
                var _actor=_crew[_i];rh_top_person(_actor.x,_actor.y,-1,0,_actor.color,_i==0,_s.time);
                rh_box(_actor.x-35,_actor.y+11,70,22,$162d3a);draw_set_halign(fa_center);rh_text(_actor.x,_actor.y+12,_actor.name,$eee4ca,.65);draw_set_halign(fa_left);
            }
        }
    } else {
        // Cutaway cabin: perimeter walls, floor grid, two solid equipment islands.
        rh_box(63,100,845,410,$172b3b); rh_box(75,125,821,373,_s.power=="air" ? $263e49 : $3b555d);
        for (var _grid=0; _grid<11; ++_grid) rh_box(88+_grid*74,143,1,340,$48616a);
        for (var _row=0; _row<5; ++_row) rh_box(88,155+_row*71,792,1,$48616a);
        rh_box(62,105,846,22,$a9b8ad); rh_box(62,489,846,21,$879d96);
        rh_box(63,127,20,362,$8da29c); rh_box(887,127,20,362,$8da29c);
        for (var _strip=0; _strip<8; ++_strip) rh_box(110+_strip*104,478,54,4,$99d8c3);
        if (_s.power=="lights") {
            rh_box(100,132,160,5,$f2dcb0); rh_box(420,132,160,5,$f2dcb0); rh_box(720,132,140,5,$f2dcb0);
        }
        rh_box(360,235,80,70,$617d7d); rh_box(360,235,80,9,$abc3b4); rh_box(372,255,55,28,$27434e);
        rh_box(620,235,100,50,$5e7575); rh_box(620,235,100,8,$b9c6b1); rh_box(630,250,80,16,$2c4550);
        rh_box(211,343,78,24,$61797c); rh_box(215,340,70,7,$b2c3ad);
        if (!_s.tasks.spareInstalled && _s.player.carrying!="spare") {
            rh_box(_s.spareX-10,_s.spareY-17,20,14,$e2bf5d); rh_box(_s.spareX-4,_s.spareY-21,8,4,$9bd4c4);
        }
        rh_box(470,173,40,45,$9da994); rh_box(479,182,22,28,$29434d);
        rh_box(485,187+(_s.power=="air" ? 13 : 0),10,10,$f0c45b);
        rh_box(510,195,100,3,_s.power=="air" ? $83d9bd : $48616a);
        rh_box(610,195,3,135,_s.power=="air" ? $83d9bd : $48616a);
        rh_box(611,330,95,3,_s.power=="air" ? $83d9bd : $48616a);
        rh_box(706,300,90,68,$8da19a); rh_box(715,309,72,33,$284852);
        rh_box(721,316,23,20,_s.tasks.airFixed ? $91debc : $e1a25f);
        rh_box(752,316,27,20,_s.tasks.spareInstalled ? $d4c378 : $1e3842);
        rh_box(715,350,72,4,$334f56);
        if (_s.repair>0 && !_s.tasks.airFixed) {
            rh_box(710,287,82,5,$142a38); rh_box(710,287,82*_s.repair/1.8,5,$8ce0bc);
        }
        rh_box(827,413,46,70,$193342); rh_box(830,413,40,8,_s.phase=="handover" ? $99e2c2 : $9a7360);
        if (_s.phase=="handover") {
            rh_top_person(340,420,1,0,$86b7c1,true,_s.time);
            rh_top_person(410,437,1,0,$e6b65d,true,_s.time);
            rh_top_person(476,417,-1,0,$91c5a8,true,_s.time);
            rh_text(672,452,"NEXT ROOM  >",$bfe9ce,.75);
        }
        rh_text(104,151,"HABITAT / CREW CABIN",$d0dbca,.7);
    }
    rh_route_draw(_s);var _p=_s.player;
    rh_top_person(_p.x,_p.y,_p.facing,abs(_p.vx)+abs(_p.vy)>15,$df8159,false,_s.time);
    if (_p.carrying=="battery") rh_battery(_p.x+_p.facing*25,_p.y-3);
    if (_p.carrying=="spare") rh_box(_p.x+_p.facing*23-8,_p.y-22,16,13,$f1cd6c);
    rh_box(0,0,960,38,$142532); rh_box(0,524,960,16,$142532);
    rh_text(24,8,"RED HORIZON",$f0d3af,.75); rh_text(815,8,"ESC  PAUSE",$d8c8b0,.7);
    rh_text(25,54,"W A S D / ARROWS   MOVE",$e5d8bb,.75);
    if (_inside) rh_text(610,54,_s.power=="air" ? "AIR  <--- BATTERY" : "LIGHTS  <--- BATTERY",$cce6cc,.75);
    if (_s.messageTime>0 && !_s.paused) {
        draw_set_halign(fa_center); rh_text(480,84,_s.message,$f3dfbb,.85); draw_set_halign(fa_left);
    }

}
