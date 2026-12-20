function leak_demo_draw(_s,_p,_started,_notes,_page=0,_deep=false,_media=undefined) {
    // Campaign owns the room, astronaut, prompt, heading and persistent cards.
    var _gold=make_color_rgb(231,186,129),_teal=make_color_rgb(133,208,201),_white=make_color_rgb(221,236,229),_muted=make_color_rgb(143,169,183);
    stage5_label("LISTEN",153,107,_muted);stage5_bar(199,115,_s.hissStrength*100,_teal,75);
    stage5_box(673,123,144,94,make_color_rgb(29,47,61));
    var _sites=leak_demo_sites();
    for(var _i=0;_i<3;_i++) {
        var _o=_sites[_i],_fault=_i==_s.caseId;
        stage5_box(_o.x-34,_o.y-48,68,39,make_color_rgb(27,45,59));
        stage5_label(chr(ord("A")+_i),_o.x,_o.y-64,_muted);
        if(_s.leakSealed&&_fault) {stage5_box(_o.x-23,_o.y-39,46,23,_muted);stage5_box(_o.x-27,_o.y-34,54,5,_gold);stage5_box(_o.x-27,_o.y-22,54,5,_gold);}
        else {
            draw_set_color(_s.inspected[_i]?(_fault?_gold:_teal):_muted);draw_circle(_o.x,_o.y-29,4,false);
            if(_fault&&point_distance(_p.x,_p.y,_o.x,_o.y)<150){draw_set_color(_white);for(var _j=0;_j<7;_j++){var _q=frac(_s.time*0.8+_j/7);draw_set_alpha((1-_q)*0.5);draw_line(_o.x+4+_q*20,_o.y-28+_q*12+(_j mod 2)*5,_o.x+13+_q*23,_o.y-30+_q*14+(_j mod 2)*5);}draw_set_alpha(1);}
        }
        if(_s.inspected[_i]&&_fault&&_s.pressureVerified){draw_set_color(make_color_rgb(161,217,178));draw_circle(_o.x+28,_o.y-45,8,false);draw_set_color(make_color_rgb(40,93,71));draw_line_width(_o.x+24,_o.y-45,_o.x+27,_o.y-42,2);draw_line_width(_o.x+27,_o.y-42,_o.x+32,_o.y-48,2);}
        else if(_s.inspected[_i])stage5_label(_fault?(_s.leakSealed?"TEST ME":"AIR LEAK"):"CLEAR",_o.x,_o.y+5,_fault?_gold:_teal);
    }
    if(_s.testRunning) {
        stage5_box(375,100,200,58,make_color_rgb(16,38,51));stage5_label("DID IT HOLD?",475,105,_teal);
        draw_set_color(_teal);for(var _j=1;_j<array_length(_s.pressureTrace);_j++)draw_line(388+(_j-1)*22,141+(_s.testStart-_s.pressureTrace[_j-1])*4,388+_j*22,141+(_s.testStart-_s.pressureTrace[_j])*4);
        stage5_bar(388,148,_s.testProgress/4*100,_gold,174);
    }
    if(_s.pressureSuccessTime>0&&!_s.paused&&_s.phase!="complete") {
        var _site=_sites[_s.caseId];stage5_box(_site.x-79,_site.y-94,158,28,make_color_rgb(229,238,223));
        stage5_label("Seal verified!",_site.x,_site.y-89,make_color_rgb(46,98,82));
    }
    if(_s.pressureVerified){stage5_label("BREAKFAST WATER",641,485,_muted);stage5_bar(724,493,_s.water,_teal,88);draw_set_color(_gold);draw_line(724+88*0.38,488,724+88*0.38,502);}
    if(point_distance(_p.x,_p.y,735,350)<65)stage5_label("O2 UP / WATER DOWN / POWER DOWN",735,416,_gold);
    if(point_distance(_p.x,_p.y,470,350)<65)stage5_label("WARMTH UP / POWER DOWN / O2 PAUSES",470,416,_gold);
    // The crew remain suited and safe; successful repairs visibly change their mood.
    for(var _j=0;_j<2;_j++) {
        var _x=335+_j*47,_y=452,_happy=_s.crewMood=="happy"||_s.crewMood=="celebrate"||_s.pressureSuccessTime>0;
        stage5_box(_x-11,_y-31,22,27,_j==0?_gold:_teal);stage5_box(_x-13,_y-45,27,24,_j==0?_gold:_teal);stage5_box(_x-7,_y-40,19,9,_white);
        if(_happy){draw_set_color(_white);draw_line_width(_x+12,_y-19,_x+22,_y-29,4);draw_line_width(_x+22,_y-29,_x+22,_y-34,4);}
    }
    draw_set_color(c_white);draw_set_alpha(1);draw_set_halign(fa_left);
}

function leak_demo_task_draw(_s) {
    var _gold=make_color_rgb(231,186,129),_teal=make_color_rgb(133,208,201),_white=make_color_rgb(221,236,229),_muted=make_color_rgb(143,169,183);
    if(_s.repairOpen&&!_s.paused) {
        draw_set_color(make_color_rgb(8,20,31));draw_set_alpha(0.18);draw_rectangle(0,0,960,540,false);draw_set_alpha(1);stage5_box(285,38,390,426,make_color_rgb(230,236,227));
        stage5_label("KAPTON + EPOXY / CATCH THAT HISS",480,65,make_color_rgb(33,69,76));
        stage5_label(_s.patchAligned?"Secure tabs 1, 2, 3. Then Enter checks.":"Arrows align the patch. Enter fits it.",480,108,make_color_rgb(27,52,61));
        stage5_box(340,160,280,176,make_color_rgb(25,47,59));
        draw_set_color(_teal);draw_roundrect(420,205,540,289,true);
        stage5_box(420+_s.patchX,205+_s.patchY,120,84,_s.patchAligned?_teal:_gold);
        for(var _j=0;_j<3;_j++){var _tx=_j==0?480:(_j==1?375:585),_ty=_j==0?174:277;stage5_box(_tx-18,_ty,36,30,_s.tabs[_j]?_teal:_muted);stage5_label(string(_j+1),_tx,_ty+3,make_color_rgb(24,42,53));}
        stage5_label("Enter / E confirm    1 2 3 tabs    Escape back",480,378,make_color_rgb(46,91,94));
        stage5_label("Game abstraction: real sealants need proper curing and checks.",480,424,make_color_rgb(65,90,101));
    }
    if(_s.task!=""&&!_s.paused&&!_s.setback) {
        draw_set_alpha(0.16);draw_set_color(make_color_rgb(8,20,31));draw_rectangle(0,0,960,540,false);draw_set_alpha(1);
        stage5_box(160,55,640,430,make_color_rgb(232,238,229));
        var _dark=make_color_rgb(28,58,67),_blue=make_color_rgb(81,150,174),_green=make_color_rgb(90,158,119),_red=make_color_rgb(178,96,72);
        stage5_label(_s.task=="oxygen"?"OGA / BUILD A BREATH":"HEATER / FIND THE COMFORT ZONE",480,77,_dark);
        stage5_label("Water "+string_format(_s.water,0,1)+"    Battery "+string_format(_s.battery,0,1)+"    Oxygen "+string_format(_s.oxygen,0,1),480,117,_dark);
        if(_s.task=="oxygen") {
            stage5_box(222,166,108,53,_s.waterConnected?_blue:_muted);stage5_label("WATER",276,181,_white);
            stage5_box(406,166,138,53,make_color_rgb(84,123,130));stage5_label("CELL",475,181,_white);
            draw_set_color(_s.waterConnected?_blue:_muted);draw_line_width(330,192,406,192,4);
            stage5_box(622,153,112,40,_s.gasRoute==1?_green:_red);stage5_label(_s.gasRoute==1?"O2 > CABIN":"H2 > CABIN",678,164,_white);
            stage5_box(622,206,112,40,_s.gasRoute==1?_blue:_red);stage5_label(_s.gasRoute==1?"H2 > RECYCLE":"O2 > RECYCLE",678,217,_white);
            draw_set_color(_s.gasRoute==1?_green:_red);draw_line_width(544,192,622,173,3);draw_line_width(544,192,622,226,3);
            stage5_label("SPLIT WHEN THE NEEDLE IS GREEN",480,267,_dark);
            stage5_box(300,300,360,16,make_color_rgb(182,197,193));stage5_box(408,300,144,16,make_color_rgb(122,188,142));
            draw_set_color(_dark);draw_line_width(300+360*_s.cellNeedle,288,300+360*_s.cellNeedle,327,3);
            stage5_label("1 water feed    2 swap gas paths    3 split",480,346,_dark);
            stage5_label("Good split: +12 O2 / -3 water / -4 battery",480,371,_dark);
        }else {
            stage5_box(232,166,110,53,_s.sensorConnected?_blue:_muted);stage5_label("SENSOR",287,181,_white);
            stage5_box(420,166,110,53,_s.heaterPower>0?_gold:_muted);stage5_label("HEATER",475,181,_dark);
            draw_set_color(_s.sensorConnected?_blue:_muted);draw_line_width(342,192,420,192,3);
            stage5_label("OFF    LOW    BOOST",654,174,_dark);stage5_label("Selected: "+string(_s.heaterPower),654,201,_dark);
            stage5_label("WARMTH "+string_format(_s.temperature,0,1)+" / LOCK INSIDE GREEN",480,267,_dark);
            stage5_box(260,300,440,16,make_color_rgb(182,197,193));stage5_box(260+440*0.72,300,440*0.12,16,make_color_rgb(122,188,142));
            draw_set_color(_dark);draw_line_width(260+440*clamp(_s.temperature/100,0,1),288,260+440*clamp(_s.temperature/100,0,1),327,3);
            stage5_label("1 sensor    Left / Right power    Enter lock",480,346,_dark);
            stage5_label("BOOST warms quickly. LOW helps you catch green.",480,371,_dark);
        }
        draw_set_halign(fa_left);draw_set_color(_dark);draw_text_ext(195,406,_s.taskMessage,20,570);
        stage5_label("Escape returns to cabin / invented game meters",480,457,make_color_rgb(67,96,103));
    }
    if(_s.setback&&!_s.paused) {
        draw_set_alpha(0.18);draw_set_color(make_color_rgb(8,20,31));draw_rectangle(0,0,960,540,false);draw_set_alpha(1);
        stage5_box(260,165,440,215,make_color_rgb(239,231,214));
        stage5_label("SUPPLIES LOW / YOU CAN TRY AGAIN",480,195,make_color_rgb(90,57,42));
        stage5_label("Press R to return to your safe checkpoint.",480,250,make_color_rgb(28,58,67));
        stage5_label("The crew is suited. Your next attempt is waiting.",480,294,make_color_rgb(28,58,67));
        stage5_label("Mistakes so far: "+string(_s.mistakes),480,337,make_color_rgb(90,57,42));
    }
    draw_set_color(c_white);draw_set_alpha(1);draw_set_halign(fa_left);
}

// Offline photos are owned by the native RedHorizon datafile manifest.
function leak_demo_media_load() {
    var _list=[
        {key:"soyuz",file:"soyuz.jpg",caption:"Soyuz MS-09 at the ISS. This photo shows the spacecraft, not the leak.",credit:"NASA archive / Alexander Gerst"},
        {key:"oxygen",file:"oxygen.jpg",caption:"Matthias Maurer beside the ISS oxygen generator.",credit:"NASA"},
        {key:"blanket",file:"blanket.jpg",caption:"A thermal blanket being fitted to Huygens. Heaters add heat; blankets help keep it.",credit:"NASA/KSC"}
    ];
    for(var _i=0;_i<array_length(_list);_i++)_list[_i].sprite=sprite_add("stage5-"+_list[_i].file,1,false,false,0,0);
    return _list;
}
function leak_demo_media_free(_media) {
    if(!is_array(_media))return;
    for(var _i=0;_i<array_length(_media);_i++)if(sprite_exists(_media[_i].sprite))sprite_delete(_media[_i].sprite);
}
function leak_demo_photo_key(_id){return _id=="oxygen"?"oxygen":(_id=="seal"||_id=="pressure"?"soyuz":"blanket");}
function leak_demo_photo(_id,_media,_x,_y,_w,_h) {
    var _key=leak_demo_photo_key(_id);
    stage5_box(_x,_y,_w,_h,make_color_rgb(212,226,224));
    if(!is_array(_media))return undefined;
    for(var _i=0;_i<array_length(_media);_i++)if(_media[_i].key==_key) {
        var _m=_media[_i];if(sprite_exists(_m.sprite)){
            var _sw=sprite_get_width(_m.sprite),_sh=sprite_get_height(_m.sprite),_scale=min(_w/_sw,_h/_sh);
            draw_set_color(c_white);draw_sprite_ext(_m.sprite,0,_x+(_w-_sw*_scale)/2,_y+(_h-_sh*_scale)/2,_scale,_scale,0,c_white,1);
        }return _m;
    }return undefined;
}
function leak_demo_discovery_draw(_id,_media,_journal=false,_deep=false) {
    var _dark=make_color_rgb(28,58,67),_card=stage5_discovery(_id);if(is_undefined(_card))return;
    draw_set_color(make_color_rgb(8,20,31));draw_set_alpha(0.15);draw_rectangle(0,0,960,540,false);draw_set_alpha(1);
    stage5_box(80,30,800,480,make_color_rgb(239,242,231));
    stage5_label(_journal?"YOUR NASA FIELD NOTES":"MISSION DISCOVERY / REAL NASA SCIENCE",480,52,make_color_rgb(46,91,94));
    stage5_label(_card.title,480,86,_dark);
    var _photo=leak_demo_photo(_id,_media,110,128,350,235);
    draw_set_halign(fa_left);draw_set_color(_dark);
    draw_text_ext(495,141,_deep?_card.details:_card.fact,22,345);
    draw_set_color(make_color_rgb(65,91,97));draw_text_ext(495,344,_journal?"Real science; game meters are simplified.":"Take your time. Your crew and resources are safely paused.",20,340);
    if(!is_undefined(_photo)){draw_text_ext(110,374,_photo.caption,19,350);draw_text_ext(110,445,"Photo: "+_photo.credit,19,350);}
    if(!_journal){stage5_box(500,446,340,40,make_color_rgb(181,216,207));stage5_label("CONTINUE / ENTER  E  SPACE",670,456,_dark);}
    if(_journal)stage5_label("Left / Right facts    Tab deeper    P source    H / Esc return",480,483,make_color_rgb(46,91,94));
    draw_set_halign(fa_left);draw_set_color(c_white);
}
// Original procedural effects; these are not recorded NASA audio.
function leak_demo_sound_asset(_kind) {
    var _rate=16000,_duration=_kind=="heat-hum"?1:(_kind=="oxygen-batch"?0.65:0.8),_count=floor(_rate*_duration);
    var _buffer=buffer_create(_count*2,buffer_fixed,1);
    for(var _i=0;_i<_count;_i++) {
        var _t=_i/_rate,_v=0,_envelope=min(1,_t/0.025)*min(1,(_duration-_t)/0.12);
        switch(_kind) {
            case "oxygen-batch":_v=sin(2*pi*(350*_t+320*_t*_t))*0.24+sin(2*pi*1050*_t)*0.07;break;
            case "heat-ready":_v=(sin(2*pi*523.25*_t)+sin(2*pi*659.25*_t)+sin(2*pi*783.99*_t))*0.09*exp(-2*_t);break;
            case "heater-trip":_v=sin(2*pi*(650*_t-210*_t*_t))*0.22*(frac(_t*7)<0.6);break;
            case "heat-hum":_v=(sin(2*pi*120*_t)+sin(2*pi*240*_t)*0.25)*0.14;_envelope=1;break;
        }
        buffer_write(_buffer,buffer_s16,round(clamp(_v*_envelope,-1,1)*32767));
    }
    return {buffer:_buffer,sound:audio_create_buffer_sound(_buffer,buffer_s16,_rate,0,_count*2,audio_mono)};
}
function leak_demo_sound_free(_asset){audio_free_buffer_sound(_asset.sound);buffer_delete(_asset.buffer);}

// Host presentation stays outside checkpoints so Retry cannot replay old cues.
function rh_leak_audio_new() {
    var _a={oxygen:leak_demo_sound_asset("oxygen-batch"),heat:leak_demo_sound_asset("heat-ready"),trip:leak_demo_sound_asset("heater-trip"),hum:leak_demo_sound_asset("heat-hum"),voice:-1,humVoice:-1,serial:0,active:false,muted:false};
    _a.humVoice=audio_play_sound(_a.hum.sound,0,true);audio_sound_gain(_a.humVoice,0,0);return _a;
}
function rh_leak_audio_reset(_a,_s) {
    _a.serial=_s.phase=="leak"?_s.leak.audioSerial:0;
    if(_a.voice!=-1){audio_stop_sound(_a.voice);_a.voice=-1;}
    if(_a.humVoice!=-1)audio_sound_gain(_a.humVoice,0,0);
}
function rh_leak_audio_tick(_a,_s,_reading) {
    var _active=_s.phase=="leak";
    if(!_active){if(_a.active)rh_leak_audio_reset(_a,_s);_a.active=false;return;}
    var _l=_s.leak;
    if(!_a.active || _l.audioSerial<_a.serial){rh_leak_audio_reset(_a,_s);_a.active=true;}
    var _quiet=_s.paused || !is_undefined(_s.story) || _a.muted || !window_has_focus() || _reading;
    if(_quiet && _a.voice!=-1){audio_stop_sound(_a.voice);_a.voice=-1;}
    if(_l.audioSerial!=_a.serial){
        _a.serial=_l.audioSerial;
        // A just-earned chime may finish over its fact card; journal/pause mute it.
        if(!_quiet && array_contains(["oxygen-batch","heat-ready","heater-trip"],_l.lastSound)){
            if(_a.voice!=-1)audio_stop_sound(_a.voice);
            var _asset=_l.lastSound=="oxygen-batch"?_a.oxygen:(_l.lastSound=="heat-ready"?_a.heat:_a.trip);
            _a.voice=audio_play_sound(_asset.sound,1,false);
        }
    }
    if(_a.humVoice!=-1)audio_sound_gain(_a.humVoice,!_quiet && _l.activeDiscovery=="" && !_l.setback && _l.task=="heat" && _l.heaterPower>0?.45:0,0);
}
function rh_leak_audio_free(_a) {
    if(_a.voice!=-1)audio_stop_sound(_a.voice);
    if(_a.humVoice!=-1)audio_stop_sound(_a.humVoice);
    leak_demo_sound_free(_a.oxygen);leak_demo_sound_free(_a.heat);leak_demo_sound_free(_a.trip);leak_demo_sound_free(_a.hum);
}
