if(nativeRenderTest){
    var _fixture=floor(nativeRenderFrame/5);
    if(_fixture>=nativeRenderCount){show_debug_message("NATIVE RENDER TEST PASS: "+string(nativeRenderCount)+" fixtures");game_end();exit;}
    if(nativeRenderFrame mod 5==0)mission=rh_native_render_fixture(_fixture);
    if(nativeRenderFrame mod 5==4){
        var _file="native-render-"+string(_fixture)+".png";surface_save(application_surface,_file);
        show_debug_message("NATIVE RENDER FILE: "+_file);
    }
    nativeRenderFrame++;exit;
}
var _isLeak=mission.phase=="leak";
if(!keyboard_check(ord("E")))leakUseRelease=false;
if(!_isLeak)leakNotes=false;
if(keyboard_check_pressed(ord("M")) && is_struct(leak_audio))leak_audio.muted=!leak_audio.muted;
if(photoMissionSeed!=mission.mission.seed){rh_photo_cleanup(photoMoments);photoMoments=rh_photo_new();photoMissionSeed=mission.mission.seed;}
var _photoInput={interact:keyboard_check_pressed(ord("E")) || keyboard_check_pressed(vk_enter),close:keyboard_check_pressed(ord("X")) || keyboard_check_pressed(vk_escape),pointer:{x:device_mouse_x_to_gui(0),y:device_mouse_y_to_gui(0),pressed:mouse_check_button_pressed(mb_left)}};
// One modal owns input at a time; pending milestone photos remain queued.
var _leakModal=_isLeak && (mission.leak.activeDiscovery!="" || leakNotes || mission.leak.repairOpen || mission.leak.task!="");
if(!_leakModal && rh_controller_photo_tick(photoMoments,mission,min(delta_time/1000000,1/30),_photoInput))exit;
if(_isLeak && keyboard_check_pressed(ord("R"))){mission=rh_retry(mission);leakNotes=false;leakUseRelease=true;rh_leak_audio_reset(leak_audio,mission);exit;}
if(_isLeak && !window_has_focus())mission.paused=true;
if(_isLeak && !mission.paused && keyboard_check_pressed(ord("H")) && is_undefined(mission.story)){
    leakNotes=!leakNotes;leakNotesPage=clamp(leakNotesPage,0,max(0,array_length(mission.leak.discoveries)-1));exit;
}
if(_isLeak && leakNotes){
    var _count=array_length(mission.leak.discoveries);
    if(_count>0){
        if(keyboard_check_pressed(vk_right))leakNotesPage=(leakNotesPage+1) mod _count;
        if(keyboard_check_pressed(vk_left))leakNotesPage=(leakNotesPage+_count-1) mod _count;
        if(keyboard_check_pressed(vk_tab))leakNotesDeep=!leakNotesDeep;
        if(keyboard_check_pressed(ord("P"))){var _card=stage5_discovery(mission.leak.discoveries[leakNotesPage]);if(is_struct(_card))url_open(_card.sourceUrl);}
    }
    if(keyboard_check_pressed(vk_escape) || keyboard_check_pressed(ord("H"))){leakNotes=false;leakUseRelease=true;}
    exit;
}
if(_isLeak && mission.leak.activeDiscovery!=""){
    var _continue=keyboard_check_pressed(ord("E")) || keyboard_check_pressed(vk_enter) || keyboard_check_pressed(vk_space) || keyboard_check_pressed(vk_escape);
    if(mouse_check_button_pressed(mb_left) && point_in_rectangle(device_mouse_x_to_gui(0),device_mouse_y_to_gui(0),500,446,840,486))_continue=true;
    if(_continue){leak_demo_dismiss_discovery(mission.leak);rh_leak_challenge_sync(mission);leakUseRelease=true;}
    exit;
}
if(_isLeak && !mission.paused && keyboard_check_pressed(vk_escape) && (mission.leak.task!="" || mission.leak.repairOpen)){
    if(mission.leak.repairOpen)leak_demo_repair(mission.leak,{cancel:true});else leak_demo_operate(mission.leak,{cancel:true});
    rh_leak_challenge_sync(mission);leakUseRelease=true;exit;
}
var _pressed=keyboard_check_pressed(vk_enter),_click=mouse_check_button_pressed(mb_left);
var _newMode="";
if(mission.phase=="title"){
    if(keyboard_check_pressed(ord("1")))_newMode="normal";
    if(keyboard_check_pressed(ord("2")))_newMode="hard";
    if(keyboard_check_pressed(ord("3")))_newMode="extreme";
    if(_newMode!=""){rh_title_select(mission,_newMode);exit;}
}
if(mission.paused && keyboard_check_pressed(ord("H")))mission.mission.settings.hints=!mission.mission.settings.hints;
if(mission.phase=="title") {
    rh_title_update(mission,{left:keyboard_check_pressed(vk_left) || keyboard_check_pressed(ord("A")),right:keyboard_check_pressed(vk_right) || keyboard_check_pressed(ord("D")),up:keyboard_check_pressed(vk_up) || keyboard_check_pressed(ord("W")),down:keyboard_check_pressed(vk_down) || keyboard_check_pressed(ord("S")),interact:_pressed || keyboard_check_pressed(ord("E")) || keyboard_check_pressed(vk_space),pointer:{x:device_mouse_x_to_gui(0),y:device_mouse_y_to_gui(0),pressed:_click}});exit;
}
if(mission.phase=="complete") {if(_pressed || keyboard_check_pressed(ord("E")) || keyboard_check_pressed(ord("T")) || _click)mission=rh_new();exit;}
if(mission.phase=="homecoming") {
    if(!window_has_focus())mission.paused=true;
    if(keyboard_check_pressed(vk_escape))mission.paused=!mission.paused;
    var _mx=device_mouse_x_to_gui(0),_my=device_mouse_y_to_gui(0);
    var _homeInput={left:keyboard_check(ord("A")) || keyboard_check(vk_left),right:keyboard_check(ord("D")) || keyboard_check(vk_right),up:keyboard_check(ord("W")) || keyboard_check(vk_up),down:keyboard_check(ord("S")) || keyboard_check(vk_down),interact:keyboard_check_pressed(ord("E")) || _pressed,skip:keyboard_check_pressed(ord("X")) || (_click && _my>490),creditsPause:keyboard_check_pressed(vk_space),fastForward:keyboard_check(vk_down) || keyboard_check(ord("F")),pointer:{x:_mx,y:_my,pressed:_click,down:mouse_check_button(mb_left)}};
    rh_home_tick(mission,min(delta_time/1000000,1/30),_homeInput);exit;
}
if(!window_has_focus())mission.paused=true;
var _mx=device_mouse_x_to_gui(0),_my=device_mouse_y_to_gui(0);
if(keyboard_check_pressed(vk_escape) || (_click && _my<65 && _mx>810))mission.paused=!mission.paused;
if(keyboard_check_pressed(ord("R"))) {
    if(!rh_is_campaign(mission.phase) || !rh_campaign_retry(mission))mission=rh_retry(mission);
    if(is_struct(leak_audio))rh_leak_audio_reset(leak_audio,mission);
    exit;
}
if(mission.paused)exit;
if(!_isLeak && is_undefined(mission.stationChallenge) && keyboard_check_pressed(ord("H")) && (is_undefined(mission.story) || mission.story.id=="discovery:read"))rh_science_read(mission);
if(keyboard_check_pressed(ord("P")) && is_struct(mission.discovery) && variable_struct_exists(mission.discovery,"sourceUrl") && !is_undefined(mission.story) && mission.story.id=="discovery:read")url_open(mission.discovery.sourceUrl);
if(!is_undefined(mission.story)) {
    if(mission.story.id=="discovery:read" && keyboard_check_pressed(ord("X"))){rh_choose_story(mission,"continue");exit;}
    var _choices=mission.story.choices,_count=array_length(_choices),_direction=0;
    if(keyboard_check_pressed(vk_right) || keyboard_check_pressed(vk_down))_direction=1;
    if(keyboard_check_pressed(vk_left) || keyboard_check_pressed(vk_up))_direction=-1;
    if(_direction!=0) {
        repeat(_count){mission.storyChoice=(mission.storyChoice+_direction+_count)mod _count;if(!_choices[mission.storyChoice].disabled)break;}
    }
    var _selected=mission.storyChoice;
    if(_click)for(var _i=0;_i<_count;++_i){var _rect=rh_story_rect(_i,_count,mission.story.id=="landing");if(point_in_rectangle(_mx,_my,_rect.x,_rect.y,_rect.x+_rect.w,_rect.y+_rect.h))_selected=_i;}
    if(_pressed || keyboard_check_pressed(ord("E")) || _click)rh_choose_story(mission,_choices[_selected].id);
    exit;
}
var _input={left:keyboard_check(ord("A")) || keyboard_check(vk_left),
    right:keyboard_check(ord("D")) || keyboard_check(vk_right),thrust:keyboard_check(vk_space),jump:keyboard_check_pressed(vk_space),
    down:keyboard_check(ord("S")) || keyboard_check(vk_down),up:keyboard_check(ord("W")) || keyboard_check(vk_up),
    interact:keyboard_check_pressed(ord("E")) || _pressed,held:_isLeak && keyboard_check(ord("E")) && !leakUseRelease,shoot:_click,aim:{x:_mx,y:_my},pointer:{x:_mx,y:_my,pressed:_click,down:mouse_check_button(mb_left)}};
if(_isLeak && mission.leak.repairOpen){
    var _tab=-1;for(var _j=0;_j<3;++_j)if(keyboard_check_pressed(ord("1")+_j))_tab=_j;
    _input.repair={moveX:(keyboard_check_pressed(vk_right)-keyboard_check_pressed(vk_left))*7,moveY:(keyboard_check_pressed(vk_down)-keyboard_check_pressed(vk_up))*7,tab:_tab,confirm:_input.interact};
    _input.interact=false;
}else if(_isLeak && mission.leak.task!=""){
    if(mission.leak.task=="oxygen")_input.operate={water:keyboard_check_pressed(ord("1")),route:keyboard_check_pressed(ord("2")),pulse:keyboard_check_pressed(ord("3")) || _input.interact};
    else {
        var _power=mission.leak.heaterPower;
        if(keyboard_check_pressed(vk_left))_power=max(0,_power-1);
        if(keyboard_check_pressed(vk_right))_power=min(2,_power+1);
        _input.operate={sensor:keyboard_check_pressed(ord("1")),power:_power,lock:_input.interact};
    }
    _input.interact=false;
}
var _dt=min(delta_time/1000000,1/30);
if(rh_is_campaign(mission.phase))rh_campaign_tick(mission,_dt,_input);
else {rh_tick(mission,_dt,_input);if(mission.phase=="handover" && mission.chapterRequested)rh_campaign_enter(mission,"greenhouse");}
